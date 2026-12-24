import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { registerSw } from './utils/registerSw';

registerSw();

createRoot(document.getElementById('root')!).render(<App />);
