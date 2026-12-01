/**
 * Микрофон → PCM16. Живёт в аудио-потоке, не мешает отрисовке страницы.
 * Float32 [-1,1] → Int16, кадры уходят на главный поток base64.
 */
class PcmWorklet extends AudioWorkletProcessor {
  process(inputs) {
    const channel = inputs[0] && inputs[0][0];
    if (!channel) return true;

    const pcm16 = new Int16Array(channel.length);
    let sum = 0;
    for (let i = 0; i < channel.length; i++) {
      const s = channel[i];
      sum += s * s;
      pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
    const rms = Math.sqrt(sum / channel.length);
    this.port.postMessage({ pcm: pcm16.buffer, rms }, [pcm16.buffer]);
    return true;
  }
}

registerProcessor("pcm-worklet", PcmWorklet);