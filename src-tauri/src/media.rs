use std::path::Path;

#[tauri::command]
pub fn find_sibling_episodes(file_path: String) -> Result<Vec<String>, String> {
    let path = Path::new(&file_path);
    let parent = match path.parent() {
        Some(p) => p,
        None => return Ok(Vec::new()),
    };

    let target_filename = match path.file_name().and_then(|n| n.to_str()) {
        Some(n) => n.to_lowercase(),
        None => return Ok(Vec::new()),
    };

    let valid_exts = ["mp4", "mkv", "webm", "avi", "mov", "ts", "m2ts"];

    let mut siblings: Vec<(String, String)> = Vec::new();
    if let Ok(entries) = std::fs::read_dir(parent) {
        for entry in entries.flatten() {
            let entry_path = entry.path();
            if entry_path.is_file() {
                if let Some(ext) = entry_path.extension().and_then(|e| e.to_str()) {
                    if valid_exts.contains(&ext.to_lowercase().as_str()) {
                        if let Some(name) = entry_path.file_name().and_then(|n| n.to_str()) {
                            siblings.push((name.to_string(), entry_path.to_string_lossy().to_string()));
                        }
                    }
                }
            }
        }
    }

    if siblings.len() <= 1 {
        return Ok(Vec::new());
    }

    let clean_base = target_filename
        .split(|c: char| c.is_ascii_digit())
        .next()
        .unwrap_or("")
        .trim();

    let mut matched: Vec<String> = siblings
        .into_iter()
        .filter(|(name, _)| {
            let lower = name.to_lowercase();
            if !clean_base.is_empty() && clean_base.len() >= 3 {
                lower.starts_with(clean_base)
            } else {
                true
            }
        })
        .map(|(_, full_path)| full_path)
        .collect();

    matched.sort();
    Ok(matched)
}

#[tauri::command]
pub fn copy_image_to_clipboard(file_path: String) -> Result<(), String> {
    let path = Path::new(&file_path);
    if !path.exists() {
        return Err("Screenshot file does not exist on disk".to_string());
    }

    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x08000000;
        let escaped_path = file_path.replace('\'', "''");
        let script = format!(
            "Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.Clipboard]::SetImage([System.Drawing.Image]::FromFile('{}'))",
            escaped_path
        );
        let status = std::process::Command::new("powershell")
            .args(["-NoProfile", "-NonInteractive", "-Command", &script])
            .creation_flags(CREATE_NO_WINDOW)
            .status()
            .map_err(|e| e.to_string())?;

        if status.success() {
            Ok(())
        } else {
            Err("PowerShell failed to copy image to clipboard".to_string())
        }
    }

    #[cfg(target_os = "macos")]
    {
        let escaped_path = file_path.replace('"', "\\\"");
        let script = format!(
            "set the clipboard to (read (POSIX file \"{}\") as JPEG picture)",
            escaped_path
        );
        let status = std::process::Command::new("osascript")
            .args(["-e", &script])
            .status()
            .map_err(|e| e.to_string())?;
        if status.success() {
            Ok(())
        } else {
            Err("AppleScript failed to copy image to clipboard".to_string())
        }
    }

    #[cfg(not(any(windows, target_os = "macos")))]
    {
        let status = std::process::Command::new("xclip")
            .args(["-selection", "clipboard", "-t", "image/png", "-i", &file_path])
            .status()
            .map_err(|e| e.to_string())?;
        if status.success() {
            Ok(())
        } else {
            Err("xclip failed to copy image to clipboard".to_string())
        }
    }
}

#[derive(serde::Serialize)]
pub struct YtDlpEntry {
    pub title: String,
    pub url: String,
}

#[derive(serde::Serialize)]
pub struct YtDlpResult {
    pub title: String,
    pub stream_url: String,
    pub audio_url: Option<String>,
    pub user_agent: Option<String>,
    pub entries: Vec<YtDlpEntry>,
}

fn ytdlp_binary_name() -> &'static str {
    if cfg!(windows) {
        "yt-dlp.exe"
    } else {
        "yt-dlp"
    }
}

fn managed_ytdlp_path(app: &tauri::AppHandle) -> Option<std::path::PathBuf> {
    use tauri::Manager;
    app.path()
        .app_data_dir()
        .ok()
        .map(|dir| dir.join("bin").join(ytdlp_binary_name()))
}

fn find_ytdlp_binary(app: &tauri::AppHandle) -> String {
    if let Some(managed) = managed_ytdlp_path(app) {
        if managed.exists() {
            return managed.to_string_lossy().to_string();
        }
    }
    if let Ok(exe) = std::env::current_exe() {
        if let Some(parent) = exe.parent() {
            let sibling = parent.join(ytdlp_binary_name());
            if sibling.exists() {
                return sibling.to_string_lossy().to_string();
            }
        }
    }
    "yt-dlp".to_string()
}

#[tauri::command]
pub async fn check_ytdlp_status(app: tauri::AppHandle) -> Result<bool, String> {
    let bin = find_ytdlp_binary(&app);
    let mut cmd = std::process::Command::new(&bin);
    cmd.arg("--version");
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x08000000);
    }
    Ok(cmd.output().map(|o| o.status.success()).unwrap_or(false))
}

#[tauri::command]
pub async fn install_ytdlp(app: tauri::AppHandle) -> Result<String, String> {
    let dest = managed_ytdlp_path(&app)
        .ok_or_else(|| "Could not resolve app data directory".to_string())?;
    if let Some(parent) = dest.parent() {
        std::fs::create_dir_all(parent)
            .map_err(|e| format!("Failed to create bin folder: {}", e))?;
    }

    let url = if cfg!(windows) {
        "https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe"
    } else if cfg!(target_os = "macos") {
        "https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_macos"
    } else {
        "https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp"
    };

    let dest_str = dest.to_string_lossy().to_string();
    let mut cmd = std::process::Command::new(if cfg!(windows) { "curl.exe" } else { "curl" });
    cmd.args(["-L", "--fail", "--silent", "--show-error", "-o", &dest_str, url]);

    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x08000000);
    }

    let output = cmd
        .output()
        .map_err(|e| format!("Failed to run curl to download yt-dlp: {}", e))?;

    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr);
        return Err(format!("Download failed: {}", stderr.trim()));
    }

    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        if let Ok(meta) = std::fs::metadata(&dest) {
            let mut perms = meta.permissions();
            perms.set_mode(0o755);
            let _ = std::fs::set_permissions(&dest, perms);
        }
    }

    Ok(dest_str)
}

fn extract_stream_fields(item: &serde_json::Value) -> (String, Option<String>, Option<String>) {
    let mut stream_url = item["url"].as_str().unwrap_or("").to_string();
    let mut audio_url: Option<String> = None;
    let mut user_agent: Option<String> = item["http_headers"]["User-Agent"]
        .as_str()
        .map(|s| s.to_string());

    if stream_url.is_empty() {
        if let Some(reqs) = item["requested_formats"].as_array() {
            if let Some(first_obj) = reqs.first() {
                if let Some(u) = first_obj["url"].as_str() {
                    stream_url = u.to_string();
                }
                if user_agent.is_none() {
                    user_agent = first_obj["http_headers"]["User-Agent"]
                        .as_str()
                        .map(|s| s.to_string());
                }
            }
            if let Some(second) = reqs.get(1).and_then(|f| f["url"].as_str()) {
                audio_url = Some(second.to_string());
            }
        }
    }

    (stream_url, audio_url, user_agent)
}

#[tauri::command]
pub async fn resolve_ytdlp_stream(
    app: tauri::AppHandle,
    url: String,
    max_height: Option<u32>,
) -> Result<YtDlpResult, String> {
    let height = max_height.unwrap_or(1080);
    let format_arg = format!(
        "best[height<={}][ext=mp4]/bestvideo[height<={}][ext=mp4]+bestaudio[ext=m4a]/bestvideo[height<={}]+bestaudio/best[height<={}]/best",
        height, height, height, height
    );
    let bin = find_ytdlp_binary(&app);
    let is_search = url.starts_with("ytsearch");

    let mut cmd = std::process::Command::new(&bin);
    if is_search {
        cmd.args(["-J", "--no-warnings", "-f", &format_arg, &url]);
    } else {
        cmd.args(["-J", "--flat-playlist", "--no-warnings", "-f", &format_arg, &url]);
    }

    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x08000000); // CREATE_NO_WINDOW
    }

    let output = cmd.output().map_err(|e| {
        if e.kind() == std::io::ErrorKind::NotFound {
            "yt-dlp is not installed yet. Click 'Install yt-dlp' below for automatic 1-click setup.".to_string()
        } else {
            format!("Failed to launch yt-dlp: {}", e)
        }
    })?;

    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr);
        return Err(format!("yt-dlp error: {}", stderr.trim()));
    }

    let json: serde_json::Value = serde_json::from_slice(&output.stdout)
        .map_err(|e| format!("Failed to parse yt-dlp JSON: {}", e))?;

    let title = json["title"].as_str().unwrap_or(&url).to_string();

    if let Some(arr) = json["entries"].as_array() {
        if is_search {
            let first = arr
                .first()
                .ok_or_else(|| "No trailer results found for this title.".to_string())?;
            let entry_title = first["title"].as_str().unwrap_or(&title).to_string();
            let (stream_url, audio_url, user_agent) = extract_stream_fields(first);
            if stream_url.is_empty() {
                return Err("yt-dlp did not return a playable trailer stream URL.".to_string());
            }
            return Ok(YtDlpResult {
                title: entry_title,
                stream_url,
                audio_url,
                user_agent,
                entries: Vec::new(),
            });
        }

        let mut entries = Vec::new();
        for item in arr {
            let entry_title = item["title"].as_str().unwrap_or("Stream Item").to_string();
            let entry_url = item["url"]
                .as_str()
                .or_else(|| item["webpage_url"].as_str())
                .unwrap_or("")
                .to_string();
            if !entry_url.is_empty() {
                entries.push(YtDlpEntry {
                    title: entry_title,
                    url: entry_url,
                });
            }
        }
        let first_url = entries
            .first()
            .map(|e| e.url.clone())
            .unwrap_or_else(|| url.clone());
        return Ok(YtDlpResult {
            title,
            stream_url: first_url,
            audio_url: None,
            user_agent: None,
            entries,
        });
    }

    let (stream_url, audio_url, user_agent) = extract_stream_fields(&json);

    if stream_url.is_empty() {
        return Err("yt-dlp did not return a playable media stream URL for this link.".to_string());
    }

    Ok(YtDlpResult {
        title,
        stream_url,
        audio_url,
        user_agent,
        entries: Vec::new(),
    })
}
