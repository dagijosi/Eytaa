use base64::Engine;
use reqwest::header::{ACCEPT_ENCODING, RANGE};
use reqwest::StatusCode;
use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use std::time::{Duration, Instant};
use tauri::{AppHandle, Emitter, Manager};
use tokio::io::AsyncWriteExt;

const TAURI_CONF_JSON: &str = include_str!("../tauri.conf.json");
const PROGRESS_EVENT: &str = "eytaa://update-download-progress";
const MAX_DOWNLOAD_ATTEMPTS: u32 = 15;
const CHUNK_STALL_TIMEOUT: Duration = Duration::from_secs(20);
const CONNECT_TIMEOUT: Duration = Duration::from_secs(15);

#[derive(Default)]
pub struct UpdaterDownloadState {
    pub cancel_flag: Arc<AtomicBool>,
    pub is_downloading: Arc<AtomicBool>,
}

struct DownloadingGuard(Arc<AtomicBool>);

impl Drop for DownloadingGuard {
    fn drop(&mut self) {
        self.0.store(false, Ordering::SeqCst);
    }
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateDownloadProgress {
    pub phase: String,
    pub downloaded: u64,
    pub total: Option<u64>,
    pub speed_bps: u64,
    pub attempt: u32,
    pub max_attempts: u32,
    pub message: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateDownloadInfo {
    pub version: String,
    pub url: String,
    pub notes: Option<String>,
}

#[derive(Debug, Deserialize)]
struct TauriConfigPartial {
    plugins: Option<TauriPluginsPartial>,
}

#[derive(Debug, Deserialize)]
struct TauriPluginsPartial {
    updater: Option<TauriUpdaterConfig>,
}

#[derive(Debug, Deserialize)]
struct TauriUpdaterConfig {
    pubkey: String,
    endpoints: Vec<String>,
}

#[derive(Debug, Deserialize)]
struct ReleaseManifest {
    version: String,
    notes: Option<String>,
    platforms: std::collections::HashMap<String, PlatformManifest>,
}

#[derive(Debug, Deserialize)]
struct PlatformManifest {
    url: String,
    signature: String,
}

fn read_updater_config() -> Result<(String, Vec<String>), String> {
    let cfg: TauriConfigPartial = serde_json::from_str(TAURI_CONF_JSON)
        .map_err(|e| format!("Failed to parse tauri.conf.json: {e}"))?;
    let updater = cfg
        .plugins
        .and_then(|p| p.updater)
        .ok_or_else(|| "Updater plugin config missing in tauri.conf.json".to_string())?;
    if updater.endpoints.is_empty() {
        return Err("No updater endpoints configured".to_string());
    }
    Ok((updater.pubkey, updater.endpoints))
}

fn current_platform_key() -> &'static str {
    #[cfg(all(target_os = "windows", target_arch = "x86_64"))]
    {
        "windows-x86_64"
    }
    #[cfg(all(target_os = "windows", target_arch = "aarch64"))]
    {
        "windows-aarch64"
    }
    #[cfg(all(target_os = "macos", target_arch = "aarch64"))]
    {
        "darwin-aarch64"
    }
    #[cfg(all(target_os = "macos", target_arch = "x86_64"))]
    {
        "darwin-x86_64"
    }
    #[cfg(all(target_os = "linux", target_arch = "x86_64"))]
    {
        "linux-x86_64"
    }
    #[cfg(all(target_os = "linux", target_arch = "aarch64"))]
    {
        "linux-aarch64"
    }
}

fn build_http_client() -> Result<reqwest::Client, String> {
    reqwest::Client::builder()
        .connect_timeout(CONNECT_TIMEOUT)
        .user_agent(concat!("EYTAA-Updater/", env!("CARGO_PKG_VERSION")))
        .build()
        .map_err(|e| format!("Failed to create HTTP client: {e}"))
}

async fn fetch_manifest_with_retries(
    client: &reqwest::Client,
    endpoints: &[String],
) -> Result<ReleaseManifest, String> {
    let mut last_err = String::from("Could not reach any update endpoint");
    for endpoint in endpoints {
        for attempt in 1..=4 {
            let res = tokio::time::timeout(
                Duration::from_secs(20),
                client.get(endpoint).send(),
            )
            .await;

            match res {
                Ok(Ok(resp)) if resp.status().is_success() => {
                    match resp.json::<ReleaseManifest>().await {
                        Ok(manifest) => return Ok(manifest),
                        Err(e) => last_err = format!("Invalid update manifest: {e}"),
                    }
                }
                Ok(Ok(resp)) => {
                    last_err = format!("Update server returned HTTP {}", resp.status());
                }
                Ok(Err(e)) => {
                    last_err = format!("Network error checking manifest: {e}");
                }
                Err(_) => {
                    last_err = "Timed out while fetching update manifest".to_string();
                }
            }

            if attempt < 4 {
                tokio::time::sleep(Duration::from_secs(attempt as u64 * 2)).await;
            }
        }
    }
    Err(last_err)
}

fn parse_content_range_total(header_val: Option<&reqwest::header::HeaderValue>) -> Option<u64> {
    let s = header_val?.to_str().ok()?;
    let slash_pos = s.rfind('/')?;
    let total_str = &s[slash_pos + 1..];
    if total_str == "*" {
        return None;
    }
    total_str.trim().parse::<u64>().ok()
}

fn emit_progress(app: &AppHandle, payload: UpdateDownloadProgress) {
    let _ = app.emit(PROGRESS_EVENT, payload);
}

fn verify_minisign_file(file_path: &Path, pubkey_b64: &str, sig_b64: &str) -> Result<(), String> {
    let pubkey_bytes = base64::engine::general_purpose::STANDARD
        .decode(pubkey_b64.trim())
        .map_err(|e| format!("Invalid updater public key encoding: {e}"))?;
    let pubkey_str = std::str::from_utf8(&pubkey_bytes)
        .map_err(|e| format!("Invalid updater public key UTF-8: {e}"))?;
    let public_key = minisign_verify::PublicKey::decode(pubkey_str)
        .map_err(|e| format!("Failed to parse updater public key: {e}"))?;

    let sig_bytes = base64::engine::general_purpose::STANDARD
        .decode(sig_b64.trim())
        .map_err(|e| format!("Invalid release signature encoding: {e}"))?;
    let sig_str = std::str::from_utf8(&sig_bytes)
        .map_err(|e| format!("Invalid release signature UTF-8: {e}"))?;
    let signature = minisign_verify::Signature::decode(sig_str)
        .map_err(|e| format!("Failed to parse release signature: {e}"))?;

    let data = std::fs::read(file_path)
        .map_err(|e| format!("Failed to read downloaded update for verification: {e}"))?;
    public_key
        .verify(&data, &signature, false)
        .map_err(|e| format!("Update signature verification failed: {e}"))?;

    Ok(())
}

fn installer_extension_from_url(url: &str) -> &str {
    let path_part = url.split('?').next().unwrap_or(url);
    if path_part.ends_with(".exe") {
        "exe"
    } else if path_part.ends_with(".msi") {
        "msi"
    } else if path_part.ends_with(".dmg") {
        "dmg"
    } else if path_part.ends_with(".AppImage") {
        "AppImage"
    } else if path_part.ends_with(".tar.gz") {
        "tar.gz"
    } else {
        "bin"
    }
}

fn sanitize_version(ver: &str) -> String {
    ver.chars()
        .map(|c| if c.is_ascii_alphanumeric() || c == '.' || c == '-' { c } else { '_' })
        .collect()
}

fn select_platform_manifest(manifest: &ReleaseManifest) -> Result<&PlatformManifest, String> {
    let platform_key = current_platform_key();

    #[cfg(target_os = "windows")]
    {
        let nsis_key = format!("{platform_key}-nsis");
        if let Some(nsis_platform) = manifest.platforms.get(&nsis_key) {
            return Ok(nsis_platform);
        }
    }

    manifest
        .platforms
        .get(platform_key)
        .ok_or_else(|| format!("No release artifact found for {platform_key}"))
}

/// Returns the direct platform download URL from `latest.json` so the UI can
/// also offer a "Download in Browser" fallback for download managers.
#[tauri::command]
pub async fn get_update_download_info() -> Result<UpdateDownloadInfo, String> {
    let (_pubkey, endpoints) = read_updater_config()?;
    let client = build_http_client()?;
    let manifest = fetch_manifest_with_retries(&client, &endpoints).await?;
    let platform = select_platform_manifest(&manifest)?;
    let url = platform.url.clone();

    Ok(UpdateDownloadInfo {
        version: manifest.version,
        url,
        notes: manifest.notes,
    })
}

/// Signals an active resumable update download to stop cleanly, preserving `.part` progress.
#[tauri::command]
pub fn cancel_resumable_update(state: tauri::State<'_, UpdaterDownloadState>) {
    state.cancel_flag.store(true, Ordering::SeqCst);
}

/// Downloads the update installer with HTTP Range resume and automatic retries,
/// verifies its minisign signature, and launches the installer.
#[tauri::command]
pub async fn download_and_install_resumable(
    app: AppHandle,
    state: tauri::State<'_, UpdaterDownloadState>,
) -> Result<(), String> {
    if state.is_downloading.swap(true, Ordering::SeqCst) {
        return Err("An update download is already in progress.".to_string());
    }
    let _guard = DownloadingGuard(Arc::clone(&state.is_downloading));
    state.cancel_flag.store(false, Ordering::SeqCst);

    emit_progress(
        &app,
        UpdateDownloadProgress {
            phase: "fetching_manifest".to_string(),
            downloaded: 0,
            total: None,
            speed_bps: 0,
            attempt: 1,
            max_attempts: MAX_DOWNLOAD_ATTEMPTS,
            message: Some("Fetching release metadata...".to_string()),
        },
    );

    let (pubkey, endpoints) = read_updater_config()?;
    let client = build_http_client()?;
    let manifest = fetch_manifest_with_retries(&client, &endpoints).await?;

    let platform = select_platform_manifest(&manifest)?;

    let cache_dir = app
        .path()
        .app_cache_dir()
        .map_err(|e| format!("Failed to resolve cache directory: {e}"))?
        .join("updates");
    tokio::fs::create_dir_all(&cache_dir)
        .await
        .map_err(|e| format!("Failed to create updates cache directory: {e}"))?;

    let clean_ver = sanitize_version(&manifest.version);
    let ext = installer_extension_from_url(&platform.url);
    let final_path: PathBuf = cache_dir.join(format!("EYTAA_{clean_ver}_update.{ext}"));
    let part_path: PathBuf = cache_dir.join(format!("EYTAA_{clean_ver}_update.{ext}.part"));

    // If a fully downloaded & verified installer already exists in cache, skip downloading.
    let mut needs_download = true;
    if final_path.exists() {
        if verify_minisign_file(&final_path, &pubkey, &platform.signature).is_ok() {
            needs_download = false;
        } else {
            let _ = tokio::fs::remove_file(&final_path).await;
        }
    }

    if needs_download {
        let mut downloaded: u64 = tokio::fs::metadata(&part_path)
            .await
            .map(|m| m.len())
            .unwrap_or(0);
        let mut total: Option<u64> = None;
        let mut last_err = String::from("Download failed");
        let mut completed = false;

        for attempt in 1..=MAX_DOWNLOAD_ATTEMPTS {
            if state.cancel_flag.load(Ordering::SeqCst) {
                emit_progress(
                    &app,
                    UpdateDownloadProgress {
                        phase: "cancelled".to_string(),
                        downloaded,
                        total,
                        speed_bps: 0,
                        attempt,
                        max_attempts: MAX_DOWNLOAD_ATTEMPTS,
                        message: Some("Download paused. Progress saved for resuming later.".to_string()),
                    },
                );
                return Err("Download cancelled by user.".to_string());
            }

            let mut req = client
                .get(&platform.url)
                .header(ACCEPT_ENCODING, "identity");
            if downloaded > 0 {
                req = req.header(RANGE, format!("bytes={downloaded}-"));
            }

            let resp_res = tokio::time::timeout(Duration::from_secs(25), req.send()).await;
            let mut resp = match resp_res {
                Ok(Ok(r)) => r,
                Ok(Err(e)) => {
                    last_err = format!("Connection error: {e}");
                    emit_retry(&app, downloaded, total, attempt, &last_err);
                    sleep_backoff(attempt, &state.cancel_flag).await;
                    continue;
                }
                Err(_) => {
                    last_err = "Connection timed out".to_string();
                    emit_retry(&app, downloaded, total, attempt, &last_err);
                    sleep_backoff(attempt, &state.cancel_flag).await;
                    continue;
                }
            };

            let status = resp.status();
            if status == StatusCode::RANGE_NOT_SATISFIABLE {
                // Verify whether the partial file already matches the full length.
                if let Some(full_len) = parse_content_range_total(resp.headers().get("content-range")) {
                    total = Some(full_len);
                    if downloaded == full_len {
                        completed = true;
                        break;
                    }
                }
                // Otherwise partial file is out of sync; restart cleanly from 0.
                let _ = tokio::fs::remove_file(&part_path).await;
                downloaded = 0;
                continue;
            }

            if !status.is_success() {
                last_err = format!("Server returned HTTP {status}");
                emit_retry(&app, downloaded, total, attempt, &last_err);
                sleep_backoff(attempt, &state.cancel_flag).await;
                continue;
            }

            let is_resumed = status == StatusCode::PARTIAL_CONTENT;
            if is_resumed {
                if let Some(cr_total) = parse_content_range_total(resp.headers().get("content-range")) {
                    total = Some(cr_total);
                } else if let Some(cl) = resp.content_length() {
                    total = Some(downloaded + cl);
                }
            } else {
                // Server returned 200 OK instead of 206; reset to 0 so we don't corrupt the file.
                downloaded = 0;
                total = resp.content_length();
            }

            let mut file = if is_resumed {
                tokio::fs::OpenOptions::new()
                    .create(true)
                    .append(true)
                    .open(&part_path)
                    .await
                    .map_err(|e| format!("Failed to open partial update file: {e}"))?
            } else {
                tokio::fs::OpenOptions::new()
                    .create(true)
                    .write(true)
                    .truncate(true)
                    .open(&part_path)
                    .await
                    .map_err(|e| format!("Failed to create update file: {e}"))?
            };

            emit_progress(
                &app,
                UpdateDownloadProgress {
                    phase: "downloading".to_string(),
                    downloaded,
                    total,
                    speed_bps: 0,
                    attempt,
                    max_attempts: MAX_DOWNLOAD_ATTEMPTS,
                    message: if is_resumed && downloaded > 0 {
                        Some("Resumed download from saved progress".to_string())
                    } else {
                        None
                    },
                },
            );

            let mut last_emit = Instant::now();
            let mut window_start = Instant::now();
            let mut window_bytes: u64 = 0;
            let mut current_speed_bps: u64 = 0;
            let mut stream_interrupted = false;

            loop {
                if state.cancel_flag.load(Ordering::SeqCst) {
                    let _ = file.flush().await;
                    emit_progress(
                        &app,
                        UpdateDownloadProgress {
                            phase: "cancelled".to_string(),
                            downloaded,
                            total,
                            speed_bps: 0,
                            attempt,
                            max_attempts: MAX_DOWNLOAD_ATTEMPTS,
                            message: Some("Download paused. Progress saved for resuming later.".to_string()),
                        },
                    );
                    return Err("Download cancelled by user.".to_string());
                }

                match tokio::time::timeout(CHUNK_STALL_TIMEOUT, resp.chunk()).await {
                    Ok(Ok(Some(chunk))) => {
                        file.write_all(&chunk)
                            .await
                            .map_err(|e| format!("Disk write error: {e}"))?;
                        let len = chunk.len() as u64;
                        downloaded += len;
                        window_bytes += len;

                        let elapsed = window_start.elapsed().as_secs_f64();
                        if elapsed >= 0.5 {
                            current_speed_bps = (window_bytes as f64 / elapsed) as u64;
                            window_bytes = 0;
                            window_start = Instant::now();
                        }

                        if last_emit.elapsed() >= Duration::from_millis(150) {
                            last_emit = Instant::now();
                            emit_progress(
                                &app,
                                UpdateDownloadProgress {
                                    phase: "downloading".to_string(),
                                    downloaded,
                                    total,
                                    speed_bps: current_speed_bps,
                                    attempt,
                                    max_attempts: MAX_DOWNLOAD_ATTEMPTS,
                                    message: None,
                                },
                            );
                        }
                    }
                    Ok(Ok(None)) => {
                        file.flush()
                            .await
                            .map_err(|e| format!("Disk flush error: {e}"))?;
                        if let Some(expected) = total {
                            if downloaded < expected {
                                last_err = format!(
                                    "Stream ended early ({downloaded} of {expected} bytes)"
                                );
                                stream_interrupted = true;
                            } else {
                                completed = true;
                            }
                        } else {
                            completed = true;
                        }
                        break;
                    }
                    Ok(Err(e)) => {
                        let _ = file.flush().await;
                        last_err = format!("Network stream interrupted: {e}");
                        stream_interrupted = true;
                        break;
                    }
                    Err(_) => {
                        let _ = file.flush().await;
                        last_err = "Download stalled for 20s".to_string();
                        stream_interrupted = true;
                        break;
                    }
                }
            }

            if completed {
                break;
            }

            if stream_interrupted && attempt < MAX_DOWNLOAD_ATTEMPTS {
                emit_retry(&app, downloaded, total, attempt, &last_err);
                sleep_backoff(attempt, &state.cancel_flag).await;
            }
        }

        if !completed {
            emit_progress(
                &app,
                UpdateDownloadProgress {
                    phase: "error".to_string(),
                    downloaded,
                    total,
                    speed_bps: 0,
                    attempt: MAX_DOWNLOAD_ATTEMPTS,
                    max_attempts: MAX_DOWNLOAD_ATTEMPTS,
                    message: Some(last_err.clone()),
                },
            );
            return Err(format!(
                "Download interrupted after {MAX_DOWNLOAD_ATTEMPTS} attempts ({last_err}). Your progress is saved — click Retry to continue."
            ));
        }

        if final_path.exists() {
            let _ = tokio::fs::remove_file(&final_path).await;
        }
        tokio::fs::rename(&part_path, &final_path)
            .await
            .map_err(|e| format!("Failed to finalize downloaded installer: {e}"))?;
    }

    emit_progress(
        &app,
        UpdateDownloadProgress {
            phase: "verifying".to_string(),
            downloaded: 1,
            total: Some(1),
            speed_bps: 0,
            attempt: 1,
            max_attempts: MAX_DOWNLOAD_ATTEMPTS,
            message: Some("Verifying release signature...".to_string()),
        },
    );

    let verify_path = final_path.clone();
    let sig_clone = platform.signature.clone();
    let verify_result = tokio::task::spawn_blocking(move || {
        verify_minisign_file(&verify_path, &pubkey, &sig_clone)
    })
    .await
    .map_err(|e| format!("Verification task failed: {e}"))?;

    if let Err(e) = verify_result {
        let _ = tokio::fs::remove_file(&final_path).await;
        return Err(e);
    }

    emit_progress(
        &app,
        UpdateDownloadProgress {
            phase: "installing".to_string(),
            downloaded: 1,
            total: Some(1),
            speed_bps: 0,
            attempt: 1,
            max_attempts: MAX_DOWNLOAD_ATTEMPTS,
            message: Some("Launching installer...".to_string()),
        },
    );

    launch_installer_and_exit(&app, &final_path)?;
    Ok(())
}

fn emit_retry(
    app: &AppHandle,
    downloaded: u64,
    total: Option<u64>,
    attempt: u32,
    reason: &str,
) {
    let mb = downloaded as f64 / (1024.0 * 1024.0);
    emit_progress(
        app,
        UpdateDownloadProgress {
            phase: "retrying".to_string(),
            downloaded,
            total,
            speed_bps: 0,
            attempt,
            max_attempts: MAX_DOWNLOAD_ATTEMPTS,
            message: Some(format!(
                "Interrupted at {mb:.1} MB ({reason}) — resuming automatically (attempt {attempt}/{MAX_DOWNLOAD_ATTEMPTS})..."
            )),
        },
    );
}

async fn sleep_backoff(attempt: u32, cancel_flag: &AtomicBool) {
    let secs = (attempt as u64 * 2).min(12);
    for _ in 0..(secs * 4) {
        if cancel_flag.load(Ordering::SeqCst) {
            return;
        }
        tokio::time::sleep(Duration::from_millis(250)).await;
    }
}

fn launch_installer_and_exit(app: &AppHandle, installer_path: &Path) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        let is_msi = installer_path
            .extension()
            .and_then(|e| e.to_str())
            .is_some_and(|e| e.eq_ignore_ascii_case("msi"));

        if is_msi {
            std::process::Command::new("msiexec")
                .arg("/i")
                .arg(installer_path)
                .arg("/passive")
                .spawn()
                .or_else(|_| {
                    std::process::Command::new("msiexec")
                        .arg("/i")
                        .arg(installer_path)
                        .spawn()
                })
                .map_err(|e| format!("Failed to launch MSI installer: {e}"))?;
        } else {
            std::process::Command::new(installer_path)
                .arg("/P")
                .spawn()
                .or_else(|_| std::process::Command::new(installer_path).spawn())
                .map_err(|e| format!("Failed to launch installer: {e}"))?;
        }
        app.exit(0);
        Ok(())
    }

    #[cfg(not(target_os = "windows"))]
    {
        let _ = app;
        tauri_plugin_opener::open_path(installer_path, None::<&str>)
            .map_err(|e| format!("Failed to open installer: {e}"))?;
        Ok(())
    }
}
