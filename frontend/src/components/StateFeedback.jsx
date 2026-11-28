export function ErrorBanner({ title = 'Không thể tải dữ liệu', message, onRetry, onDismiss }) {
  return (
    <div className="error-banner" role="alert">
      <span className="error-symbol" aria-hidden="true">!</span>
      <div className="error-copy"><strong>{title}</strong><p>{message}</p></div>
      <div className="error-actions">
        {onRetry && <button type="button" onClick={onRetry}>Thử lại</button>}
        {onDismiss && <button type="button" onClick={onDismiss}>Đóng</button>}
      </div>
    </div>
  )
}
