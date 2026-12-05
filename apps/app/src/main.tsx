import { createRoot } from 'react-dom/client';
import App from './App';
import { createStore } from './store/idb';
import './styles.css';

createRoot(document.getElementById('root')!).render(<App store={createStore()} />);
