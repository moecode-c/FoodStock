import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import { Logo, Price, StatusPill } from './components/ui/index.jsx';

export default function App() {
  return (
    <div className="shell" style={{ padding: 40, display: 'grid', gap: 16 }}>
      <Logo />
      <Price value={1250} />
      <StatusPill status="preparing" />
    </div>
  );
}
