const { TextEncoder, TextDecoder } = require('text-encoding');
global.TextEncoder = TextEncoder;
global.TextDecoder = TextDecoder;

const { registerRootComponent } = require('expo');
const App = require('./App').default;

registerRootComponent(App);
