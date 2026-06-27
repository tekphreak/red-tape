class GameSpeech {
  constructor() {
    this.synth = window.speechSynthesis;
    this.voice = null;
    this.speechEnabled = true;

    const pickVoice = () => {
      const voices = this.synth.getVoices();
      if (!voices.length) return;
      this.voice =
        voices.find(v => /david|mark|fred|daniel/i.test(v.name) && v.lang.startsWith('en')) ||
        voices.find(v => v.lang === 'en-US') ||
        voices.find(v => v.lang.startsWith('en')) ||
        voices[0];
    };
    pickVoice();
    this.synth.addEventListener('voiceschanged', pickVoice);
  }

  getVoiceList() {
    return this.synth.getVoices()
      .filter(v => v.lang.startsWith('en'))
      .slice(0, 9);
  }

  speak(text) {
    if (!this.speechEnabled) return;
    this.synth.cancel();

    // Strip formatting characters that read poorly aloud
    const clean = text
      .replace(/\s*—\s*/g, '. ')   // em dash → short pause
      .replace(/\s*\/\s*/g, '. ')  // slash → pause
      .replace(/\[\w[\w\s]*\]/g, '')  // strip [BRACKET TAGS]
      .replace(/\s{2,}/g, ' ')
      .replace(/[●·]/g, '')
      .trim();

    if (!clean) return;

    const utt = new SpeechSynthesisUtterance(clean);
    if (this.voice) utt.voice = this.voice;
    utt.rate   = 0.88;
    utt.pitch  = 0.62;
    utt.volume = 0.72;
    this.synth.speak(utt);
  }

  speakFemale(text) {
    if (!this.speechEnabled) return;
    this.synth.cancel();
    const voices = this.synth.getVoices();
    const femaleVoice =
      voices.find(v => /zira|samantha|victoria|karen|moira|tessa|fiona|allison|ava|susan|linda|kate/i.test(v.name) && v.lang.startsWith('en')) ||
      voices.find(v => /female/i.test(v.name) && v.lang.startsWith('en')) ||
      voices.find(v => v.lang.startsWith('en') && (!this.voice || v.name !== this.voice.name)) ||
      this.voice;
    const clean = text.replace(/\s*—\s*/g, '. ').replace(/\s*\/\s*/g, '. ').replace(/\s{2,}/g, ' ').trim();
    if (!clean) return;
    const utt = new SpeechSynthesisUtterance(clean);
    if (femaleVoice) utt.voice = femaleVoice;
    utt.rate   = 0.88;
    utt.pitch  = 1.1;
    utt.volume = 0.72;
    this.synth.speak(utt);
  }

  stop() {
    this.synth.cancel();
  }
}
