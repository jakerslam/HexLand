import React from 'react';
import {createRoot} from 'react-dom/client';
import './style.css';
import './cities-knights.css';
import {CharacterStudio} from './CharacterStudio';
createRoot(document.getElementById('root')!).render(<CharacterStudio onBack={()=>{}}/>);
