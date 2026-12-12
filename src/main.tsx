import { render } from 'preact';
import { installFonts } from './fonts';
import { cssVars } from './core/theme';
import { App } from './ui/App';
import './styles.css';

installFonts();
document.documentElement.setAttribute('style', cssVars());
render(<App />, document.getElementById('app')!);
