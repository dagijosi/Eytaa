use tauri::{Emitter, Manager};

mod db;
mod media;
mod library;
mod power;
mod taskbar;
mod thumbnailer;
mod tray;
mod updater;
mod watcher;

#[cfg(windows)]
fn setup_dll_environment() {
    use std::os::windows::ffi::OsStrExt;
    use std::path::PathBuf;

    let mut candidate_dirs: Vec<PathBuf> = Vec::new();

    if let Ok(exe_path) = std::env::current_exe() {
        if let Some(exe_dir) = exe_path.parent() {
            candidate_dirs.push(exe_dir.to_path_buf());
            candidate_dirs.push(exe_dir.join("lib"));
            candidate_dirs.push(exe_dir.join("../../../src-tauri/lib"));
            candidate_dirs.push(exe_dir.join("../../src-tauri/lib"));
            candidate_dirs.push(exe_dir.join("../src-tauri/lib"));
        }
    }

    if let Ok(cwd) = std::env::current_dir() {
        candidate_dirs.push(cwd.join("src-tauri").join("lib"));
        candidate_dirs.push(cwd.join("lib"));
    }

    for dir in &candidate_dirs {
        if dir.exists() {
            let has_mpv = dir.join("libmpv-2.dll").exists();
            let has_wrapper = dir.join("libmpv-wrapper.dll").exists();

            if has_mpv || has_wrapper {
                if let Ok(canonical) = dir.canonicalize() {
                    if let Ok(exe_path) = std::env::current_exe() {
                        if let Some(exe_dir) = exe_path.parent() {
                            let target_wrapper = exe_dir.join("libmpv-wrapper.dll");
                            let source_wrapper = canonical.join("libmpv-wrapper.dll");
                            if source_wrapper.exists() && !target_wrapper.exists() {
                                let _ = std::fs::copy(&source_wrapper, &target_wrapper);
                            }

                            let target_mpv = exe_dir.join("libmpv-2.dll");
                            let source_mpv = canonical.join("libmpv-2.dll");
                            if source_mpv.exists() && !target_mpv.exists() {
                                if std::fs::hard_link(&source_mpv, &target_mpv).is_err() {
                                    let _ = std::fs::copy(&source_mpv, &target_mpv);
                                }
                            }
                        }
                    }

                    let wide_path: Vec<u16> = canonical
                        .as_os_str()
                        .encode_wide()
                        .chain(std::iter::once(0))
                        .collect();

                    unsafe {
                        windows_sys::Win32::System::LibraryLoader::SetDllDirectoryW(
                            wide_path.as_ptr(),
                        );
                    }
                    println!(
                        "[EYTAA] Native DLL directory configured: {:?}",
                        canonical
                    );
                    break;
                }
            }
        }
    }
}

mod pip;

use std::sync::Mutex;

pub struct LaunchState {
    pub file_path: Mutex<Option<String>>,
}

fn extract_media_arg(args: &[String]) -> Option<String> {
    for arg in args.iter().skip(1) {
        if !arg.starts_with('-') && !arg.is_empty() {
            let cleaned = arg.trim_matches('"').trim_matches('\'').trim().to_string();
            if !cleaned.is_empty() {
                return Some(cleaned);
            }
        }
    }
    None
}

fn get_eytaa_db_path() -> Option<std::path::PathBuf> {
    let mut candidate_dirs = Vec::new();

    if let Ok(app_data) = std::env::var("APPDATA") {
        candidate_dirs.push(std::path::PathBuf::from(app_data).join("com.dagi.eytaa"));
    }
    if let Ok(local_app_data) = std::env::var("LOCALAPPDATA") {
        candidate_dirs.push(std::path::PathBuf::from(local_app_data).join("com.dagi.eytaa"));
    }
    if let Ok(home) = std::env::var("HOME") {
        candidate_dirs.push(
            std::path::PathBuf::from(&home)
                .join("Library")
                .join("Application Support")
                .join("com.dagi.eytaa"),
        );
        candidate_dirs.push(
            std::path::PathBuf::from(home)
                .join(".local")
                .join("share")
                .join("com.dagi.eytaa"),
        );
    }

    for dir in candidate_dirs {
        let eytaa = dir.join("eytaa.db");
        if eytaa.exists() {
            return Some(eytaa);
        }
        let vistara = dir.join("vistara.db");
        if vistara.exists() {
            return Some(vistara);
        }
    }
    None
}

fn should_reuse_single_window() -> bool {
    if let Some(db_path) = get_eytaa_db_path() {
        // MUST open in Read-Only mode with URI and NO_MUTEX flags so it never conflicts
        // with another running process holding a database handle.
        let flags = rusqlite::OpenFlags::SQLITE_OPEN_READ_ONLY
            | rusqlite::OpenFlags::SQLITE_OPEN_NO_MUTEX
            | rusqlite::OpenFlags::SQLITE_OPEN_URI;

        if let Ok(conn) = rusqlite::Connection::open_with_flags(&db_path, flags) {
            let _ = conn.busy_timeout(std::time::Duration::from_millis(1000));
            if let Ok(mut stmt) = conn.prepare("SELECT value FROM user_preferences WHERE key = 'reuseSingleWindow'") {
                if let Ok(val) = stmt.query_row([], |row| row.get::<_, String>(0)) {
                    let cleaned = val.trim().trim_matches('"').to_lowercase();
                    return cleaned == "true" || cleaned == "1";
                }
            }
        }
    }
    // Default: false (Allow multiple windows by default, matching UI setting)
    false
}

#[tauri::command]
fn open_new_window(file_path: Option<String>) -> Result<(), String> {
    let current_exe = std::env::current_exe().map_err(|e| e.to_string())?;
    let mut cmd = std::process::Command::new(current_exe);
    if let Some(path) = file_path {
        if !path.trim().is_empty() {
            cmd.arg(path);
        }
    }
    cmd.spawn().map_err(|e| format!("Failed to spawn new player instance: {}", e))?;
    Ok(())
}

#[tauri::command]
fn get_launch_file(state: tauri::State<'_, LaunchState>) -> Option<String> {
    let mut file = state.file_path.lock().ok()?;
    file.take()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    #[cfg(windows)]
    setup_dll_environment();

    let initial_file = extract_media_arg(&std::env::args().collect::<Vec<_>>());

    let mut builder = tauri::Builder::default();

    if should_reuse_single_window() {
        builder = builder.plugin(tauri_plugin_single_instance::init(|app, args, _cwd| {
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.show();
                let _ = window.unminimize();
                let _ = window.set_focus();
            }
            if let Some(file) = extract_media_arg(&args) {
                let _ = app.emit("open-file-requested", file);
            }
        }));
    }

    builder
        .register_uri_scheme_protocol("eytaa-thumb", |ctx, request| {
            let path = request.uri().path().trim_start_matches('/');
            let mut parts = path.splitn(2, '/');
            let kind = parts.next().unwrap_or("");
            let filename = parts.next().unwrap_or("");
            if let Some(file_path) =
                thumbnailer::resolve_thumb_file_for_uri(ctx.app_handle(), kind, filename)
            {
                if let Ok(bytes) = std::fs::read(&file_path) {
                    return tauri::http::Response::builder()
                        .status(200)
                        .header("Content-Type", "image/jpeg")
                        .header("Cache-Control", "public, max-age=86400")
                        .body(bytes)
                        .unwrap();
                }
            }
            tauri::http::Response::builder()
                .status(404)
                .body(Vec::new())
                .unwrap()
        })
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_libmpv::init())
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .setup(move |app| {
            app.manage(LaunchState {
                file_path: Mutex::new(initial_file),
            });

            if let Some(icon) = app.default_window_icon() {
                if let Some(window) = app.get_webview_window("main") {
                    let _ = window.set_icon(icon.clone());
                }
            }
            let db_state = db::init_db(app.handle())
                .map_err(|e| Box::<dyn std::error::Error>::from(e))?;

            // Collect the registered library roots before moving the DB state so
            // the live watcher can start observing them immediately.
            let library_roots = match db_state.conn.lock() {
                Ok(conn) => db::list_library_folder_paths(&conn),
                Err(_) => Vec::new(),
            };
            app.manage(db_state);

            // Start the live folder watcher so newly added files appear without a rescan.
            let watcher = watcher::LibraryWatcher::start(app.handle().clone(), library_roots);
            app.manage(watcher);
            app.manage(updater::UpdaterDownloadState::default());

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_launch_file,
            open_new_window,
            db::db_get_preference,
            db::db_set_preference,
            db::db_get_resume_position,
            db::db_set_resume_position,
            db::db_add_history,
            db::db_get_recent_files,
            db::db_delete_history,
            db::db_clear_history,
            db::db_add_library_folder,
            db::db_remove_library_folder,
            db::db_get_library_folders,
            db::db_save_library_items,
            db::db_get_library_items,
            db::db_toggle_favorite,
            db::db_get_favorites,
            db::db_is_favorite,
            db::db_get_unfinished_videos,
            db::db_save_playlist,
            db::db_get_playlists,
            db::db_get_playlist_items,
            db::db_delete_playlist,
            media::find_sibling_episodes,
            media::copy_image_to_clipboard,
            media::check_ytdlp_status,
            media::install_ytdlp,
            media::resolve_ytdlp_stream,
            library::scan_local_folder,
            library::cancel_library_scan,
            library::export_playlist_to_file,
            library::import_playlist_from_file,
            library::export_collection_to_file,
            library::import_collection_from_file,
            db::db_reconcile_missing_items,
            db::db_clean_missing_items,
            db::db_reclassify_all_media,
            db::db_update_media_metadata,
            db::db_update_series_metadata,
            db::db_set_watched_status,
            db::db_set_series_watched_status,
            db::db_get_next_episode,
            db::db_get_series_overview,
            db::db_get_series_metadata,
            db::db_save_series_metadata,
            db::db_delete_media_file,
            db::db_get_watch_report,
            db::db_get_watched_archive,
            db::db_delete_archive_item,
            thumbnailer::get_thumbnail,
            thumbnailer::get_video_scrub_frame,
            thumbnailer::get_thumbnail_cache_stats,
            thumbnailer::clean_thumbnail_cache,
            thumbnailer::probe_media_metadata,
            db::db_update_probed_metadata,
            db::db_get_bookmarks,
            db::db_add_bookmark,
            db::db_delete_bookmark,
            db::db_get_collections,
            db::db_create_collection,
            db::db_rename_collection,
            db::db_delete_collection,
            db::db_add_to_collection,
            db::db_remove_from_collection,
            db::db_get_collection_items,
            db::db_export_backup,
            db::db_import_backup,
            power::get_power_status,
            power::set_playback_wake_lock,
            taskbar::set_taskbar_progress,
            tray::set_tray_enabled,
            pip::enter_pip,
            pip::exit_pip,
            updater::get_update_download_info,
            updater::download_and_install_resumable,
            updater::cancel_resumable_update,
        ])
        .run(tauri::generate_context!())
        .expect("error while running EYTAA application");
}
