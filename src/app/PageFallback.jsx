export function PageFallback() {
  return (
    <div className="page wrap" style={{ minHeight: '60vh', display: 'grid', placeItems: 'center' }}>
      <div className="spinner" />
    </div>
  );
}
