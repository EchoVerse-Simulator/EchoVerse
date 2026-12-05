import { createRoot } from 'react-dom/client';
import App from './App';
import { createRegister } from './registration';
import { createStore } from './store/idb';
import './styles.css';

createRoot(document.getElementById('root')!).render(<App store={createStore()} register={createRegister()} />);
