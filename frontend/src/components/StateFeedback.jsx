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

export function EmptyState({ title = 'Chưa có dữ liệu', description, actionLabel, onAction }) {
  return (
    <div className="user-empty" style={{ textAlign: 'center', padding: '40px 20px' }}>
      <h3 style={{ margin: '0 0 8px', fontSize: '1.2rem', color: '#1e293b' }}>{title}</h3>
      {description && <p style={{ margin: '0 0 16px', color: '#64748b' }}>{description}</p>}
      {actionLabel && onAction && (
        <button className="primary-button" type="button" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  )
}

