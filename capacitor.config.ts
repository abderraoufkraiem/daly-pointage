import type { CapacitorConfig } from '@capacitor/cli';
const config: CapacitorConfig = { appId: 'com.dalypointage.app', appName: 'Daly Pointage', webDir: 'dist', bundledWebRuntime: false, plugins: { CapacitorSQLite: { iosDatabaseLocation: 'Library/CapacitorDatabase', androidIsEncryption: false, androidBiometric: { biometricAuth: false, title: 'Daly Pointage' } } } };
export default config;
