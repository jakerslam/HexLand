import React from 'react';
import {createRoot} from 'react-dom/client';
import App from './App';
import {AppErrorBoundary} from './AppErrorBoundary';
import {MobileLandscapeGate} from './MobileLandscapeGate';
import {installIssueRecorder} from './alphaDiagnostics';
import './style.css';
installIssueRecorder();
createRoot(document.getElementById('root')!).render(<React.StrictMode><AppErrorBoundary><MobileLandscapeGate><App/></MobileLandscapeGate></AppErrorBoundary></React.StrictMode>);
