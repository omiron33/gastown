use cipherphall_engine::tauri as engine;

pub type EngineResult<T> = engine::CommandResult<T>;
pub type EngineStatus = engine::EngineStatus;
pub type QueueJobRequest = engine::QueueJobRequest;
pub type StartOperationRequest = engine::StartOperationRequest;

pub fn init(grid_dir: Option<String>) -> EngineResult<bool> {
    engine::sr_init_lib(grid_dir)
}

pub fn status() -> EngineResult<EngineStatus> {
    engine::sr_get_status_lib()
}

pub fn jobs(status_filter: Option<String>) -> EngineResult<Vec<cipherphall_engine::engine::types::JobSummary>> {
    engine::sr_get_jobs_lib(status_filter)
}

pub fn job_board() -> EngineResult<Vec<cipherphall_engine::engine::types::JobSummary>> {
    engine::sr_get_job_board_lib()
}

pub fn queue_job(request: QueueJobRequest) -> EngineResult<cipherphall_engine::engine::types::JobSummary> {
    engine::sr_queue_job_lib(request)
}

pub fn operations(active_only: Option<bool>) -> EngineResult<Vec<cipherphall_engine::engine::types::OperationSummary>> {
    engine::sr_get_operations_lib(active_only)
}

pub fn runners(available_only: Option<bool>) -> EngineResult<Vec<cipherphall_engine::engine::types::RunnerSummary>> {
    engine::sr_get_runners_lib(available_only)
}

pub fn cancel_job(job_id: String, reason: Option<String>) -> EngineResult<bool> {
    engine::sr_cancel_job_lib(job_id, reason)
}

pub fn retry_job(job_id: String) -> EngineResult<cipherphall_engine::engine::types::JobSummary> {
    engine::sr_retry_job_lib(job_id)
}

pub fn compact_ledger() -> EngineResult<bool> {
    engine::sr_compact_ledger_lib()
}
