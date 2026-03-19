export async function getDefaultDeviceName() {
  const platform = await chrome.runtime.getPlatformInfo();
  return `Chrome ${platform.os}`;
}
