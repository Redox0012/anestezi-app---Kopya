import { Component } from 'react';

// Bir bileşen çökerse tüm ekranın boş kalması yerine anlaşılır bir hata ekranı gösterir.
export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) { return { error }; }

  componentDidCatch(error, info) { console.error('Arayüz hatası:', error, info?.componentStack); }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div role="alert" style={{ maxWidth: 560, margin: '12vh auto', padding: 24, borderRadius: 16, border: '1px solid #334155', background: '#0f172a', color: '#e2e8f0', fontFamily: 'inherit' }}>
        <h1 style={{ fontSize: 18, fontWeight: 800, marginBottom: 8 }}>Bir şeyler ters gitti</h1>
        <p style={{ fontSize: 13, color: '#94a3b8', marginBottom: 16 }}>
          Uygulama beklenmeyen bir hatayla karşılaştı. İlerleme verilerin bu cihazda duruyor; silinmedi.
        </p>
        <pre style={{ fontSize: 11, whiteSpace: 'pre-wrap', color: '#fda4af', marginBottom: 16 }}>{String(this.state.error?.message || this.state.error)}</pre>
        <button type="button" onClick={() => this.setState({ error: null })} style={{ marginRight: 8, padding: '8px 14px', borderRadius: 12, background: '#22d3ee', color: '#020617', fontWeight: 800, fontSize: 12 }}>Tekrar dene</button>
        <button type="button" onClick={() => window.location.reload()} style={{ padding: '8px 14px', borderRadius: 12, border: '1px solid #475569', color: '#e2e8f0', fontWeight: 700, fontSize: 12 }}>Sayfayı yenile</button>
      </div>
    );
  }
}
