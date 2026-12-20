// FastAPI expects mono signed PCM16 at 16 kHz and sends 24 kHz audio.
export function encodePcm(input) {
  const pcm = new Int16Array(input.length);
  for (let i = 0; i < input.length; i++) {
    const sample = Math.max(-1, Math.min(1, input[i]));
    pcm[i] = sample < 0 ? sample * 32768 : sample * 32767;
  }
  return pcm.buffer;
}
export function createAudio(onPlaybackEnd) {
  let playback, recorder, processor, source, stream;
  let lastNode;
  let inputMeter, outputMeter;
  const samplesNow = new Float32Array(512);
  function meter(context) {
    const analyser = context.createAnalyser();
    analyser.fftSize = samplesNow.length;
    return analyser;
  }
  // Read the signal at playback time, not when buffered audio arrives.
  function level(phase) {
    const analyser = phase === "listening" ? inputMeter : outputMeter;
    if (!analyser) return 0;
    analyser.getFloatTimeDomainData(samplesNow);
    let power = 0;
    for (const sample of samplesNow) power += sample * sample;
    return Math.min(1, Math.sqrt(power / samplesNow.length) * 6);
  }
  let nextTime = 0;
  function resume() {
    playback ??= new AudioContext({ sampleRate: 24000 });
    playback.resume().catch(console.error);
  }
  function play(bytes) {
    if (!bytes.byteLength) return;
    resume();
    const samples = new Int16Array(bytes);
    const buffer = playback.createBuffer(1, samples.length, 24000);
    const output = buffer.getChannelData(0);
    samples.forEach((v, i) => {
      output[i] = v / 32768;
    });
    const node = playback.createBufferSource();
    lastNode = node;
    node.onended = () => {
      if (lastNode === node) onPlaybackEnd?.();
    };
    node.buffer = buffer;
    if (!outputMeter) {
      outputMeter = meter(playback);
      outputMeter.connect(playback.destination);
    }
    node.connect(outputMeter);
    nextTime = Math.max(nextTime, playback.currentTime);
    node.start(nextTime);
    nextTime += buffer.duration;
  }
  function record(mic, onSamples) {
    stream = mic;
    recorder = new AudioContext({ sampleRate: 16000 });
    recorder.resume().catch(console.error);
    source = recorder.createMediaStreamSource(stream);
    processor = recorder.createScriptProcessor(1024, 1, 1);
    processor.onaudioprocess = (event) => {
      onSamples(event.inputBuffer.getChannelData(0));
    };
    inputMeter = meter(recorder);
    source.connect(inputMeter);
    inputMeter.connect(processor);
    processor.connect(recorder.destination);
  }
  function stop() {
    stream?.getTracks().forEach((t) => t.stop());
    if (processor) {
      processor.onaudioprocess = null;
      processor.disconnect();
    }
    source?.disconnect();
    inputMeter?.disconnect();
    inputMeter = null;
    recorder?.close();
    recorder = processor = source = stream = null;
  }
  function close() {
    stop();
    silence();
  }
  function silence() {
    lastNode = null;
    outputMeter?.disconnect();
    outputMeter = null;
    playback?.close();
    playback = null;
    nextTime = 0;
  }
  return { resume, record, stop, play, close, silence, level };
}
