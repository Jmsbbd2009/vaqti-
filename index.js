import { registerRootComponent } from 'expo';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import './src/tasbehLock.js';
import App from './src/App';
registerRootComponent(() => React.createElement(SafeAreaProvider, null, React.createElement(App)));
