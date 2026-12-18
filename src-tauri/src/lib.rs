mod media;
mod notify;
mod store;
mod window;

use media::MediaFiles;
use std::sync::atomic::{AtomicBool, Ordering};
use store::DataFiles;
use tauri::{Manager, State};
#[cfg(desktop)]
use tauri::WindowEvent;

pub struct AppState {
    pub data: DataFiles,
    pub media: MediaFiles,
    /// Closing the window keeps Luvie in the tray so reminders still arrive.
    pub close_to_tray: AtomicBool,
}

/// Contents of the data file (`which` = "main") or of the previous save ("backup").
#[tauri::command]
fn data_read(state: State<'_, AppState>, which: String) -> Result<Option<String>, String> {
    state.data.read(&which)
}

/// Atomically replaces the data file; the previous version is kept as the backup.
#[tauri::command]
fn data_write(state: State<'_, AppState>, contents: String) -> Result<(), String> {
    state.data.write(&contents)
}

/// Moves an unreadable data file aside so recovery never overwrites it.
#[tauri::command]
fn data_quarantine(state: State<'_, AppState>) -> Result<String, String> {
    state.data.quarantine()
}

/// Copies the data file into the backups folder and returns the copy's path.
#[tauri::command]
fn data_backup(state: State<'_, AppState>) -> Result<String, String> {
    state.data.backup()
}

#[tauri::command]
fn data_location(state: State<'_, AppState>) -> String {
    state.data.main_path().to_string_lossy().into_owned()
}

#[tauri::command]
fn media_write(state: State<'_, AppState>, data: String, ext: String) -> Result<String, String> {
    state.media.write(&data, &ext)
}

#[tauri::command]
fn media_read(state: State<'_, AppState>, name: String) -> Result<Option<String>, String> {
    state.media.read(&name)
}

#[tauri::command]
fn media_delete(state: State<'_, AppState>, name: String) -> Result<(), String> {
    state.media.delete(&name)
}

#[tauri::command]
fn media_prune(state: State<'_, AppState>, keep: Vec<String>) -> Result<usize, String> {
    state.media.prune(&keep)
}

#[tauri::command]
fn set_close_to_tray(state: State<'_, AppState>, enabled: bool) {
    state.close_to_tray.store(enabled, Ordering::Relaxed);
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default().plugin(tauri_plugin_notification::init());
    #[cfg(desktop)]
    let builder = desktop_plugins(builder);
    builder
        .setup(|app| {
            let data_dir = app.path().app_data_dir()?;
            std::fs::create_dir_all(&data_dir)?;
            app.manage(AppState {
                data: DataFiles::new(data_dir.clone()),
                media: MediaFiles::new(data_dir.join("media")),
                close_to_tray: AtomicBool::new(true),
            });
            #[cfg(desktop)]
            window::install_tray(app.handle())?;
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            data_read,
            data_write,
            data_quarantine,
            data_backup,
            data_location,
            media_write,
            media_read,
            media_delete,
            media_prune,
            set_close_to_tray,
            notify::show_notification,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Luvie");
}

/// Tray, single instance and window state: desktop only.
#[cfg(desktop)]
fn desktop_plugins(builder: tauri::Builder<tauri::Wry>) -> tauri::Builder<tauri::Wry> {
    builder
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            window::show_main(app);
        }))
        .plugin(tauri_plugin_window_state::Builder::default().build())
        .on_window_event(|window, event| {
            if window.label() != "main" {
                return;
            }
            if let WindowEvent::CloseRequested { api, .. } = event {
                let keep = window
                    .try_state::<AppState>()
                    .is_some_and(|s| s.close_to_tray.load(Ordering::Relaxed));
                if keep {
                    api.prevent_close();
                    let _ = window.hide();
                }
            }
        })
}
