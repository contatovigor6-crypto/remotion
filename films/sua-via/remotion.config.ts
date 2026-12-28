import {existsSync} from 'node:fs';
import {Config} from '@remotion/cli/config';

Config.setEntryPoint('src/index.ts');
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(97);
Config.setColorSpace('bt709');
Config.setCrf(14);
Config.setAudioCodec('aac');
Config.setAudioBitrate('320k');
Config.setOverwriteOutput(true);

// Onde este navegador não existe, o Remotion usa o dele.
const navegadorInstalado = '/opt/pw-browsers/chromium_headless_shell';
if (existsSync(navegadorInstalado)) {
	Config.setBrowserExecutable(navegadorInstalado);
}
