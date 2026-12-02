mod commands;
mod models;
mod services;

use std::sync::Arc;
use tauri::{RunEvent, WebviewUrl, WebviewWindowBuilder};

use commands::catalog::{
    clear_catalog_cache, get_catalog_status, refresh_catalog, search_catalog, CatalogState,
};
use commands::discord::check_discord_status;
use commands::runner::{
    list_active_runners, start_game_runner, stop_all_runners, stop_game_runner, RunnerState,
};
use services::catalog::CatalogService;
use services::paths::PortablePaths;
use services::runner::RunnerService;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let paths = PortablePaths::resolve();
    let catalog_service = Arc::new(CatalogService::new(paths.catalog_cache_file()));
    let runner_service = Arc::new(RunnerService::new(
        paths.games_dir.clone(),
        paths.base_runner_file(),
    ));

    let runner_for_exit = Arc::clone(&runner_service);
    let webview_dir = paths.webview_dir.clone();

    let app = tauri::Builder::default()
        .manage(CatalogState(catalog_service))
        .manage(RunnerState(runner_service))
        .setup(move |app| {
            let mut builder =
                WebviewWindowBuilder::new(app, "main", WebviewUrl::App("index.html".into()))
                    .title("DisQuest")
                    .inner_size(980.0, 640.0)
                    .min_inner_size(820.0, 540.0)
                    .max_inner_size(980.0, 640.0)
                    .maximizable(false)
                    .decorations(false)
                    .resizable(true)
                    .center();

            #[cfg(target_os = "windows")]
            {
                builder = builder.data_directory(webview_dir.clone());
            }

            builder.build()?;
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_catalog_status,
            search_catalog,
            refresh_catalog,
            clear_catalog_cache,
            check_discord_status,
            start_game_runner,
            stop_game_runner,
            stop_all_runners,
            list_active_runners,
        ])
        .build(tauri::generate_context!())
        .expect("error while building DisQuest");

    app.run(move |_app_handle, event| {
        if let RunEvent::Exit = event {
            let _ = runner_for_exit.stop_all(true);
        }
    });
}
