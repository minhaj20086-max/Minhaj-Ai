(function () {
  if (window.minhajVoiceLoaded) return;
  window.minhajVoiceLoaded = true;

  let voiceEnabled = true;
  let selectedVoice = null;
  let lastSpoken = new WeakSet();

  const synth = window.speechSynthesis;

  // Find Bengali voice
  function loadBengaliVoice() {
    const voices = synth.getVoices();

    const bengaliVoices = voices.filter(voice =>
      voice.lang &&
      voice.lang.toLowerCase().startsWith('bn')
    );

    selectedVoice =
      bengaliVoices.find(v =>
        /female|woman|google.*bengali/i.test(v.name)
      ) || bengaliVoices[0] || null;

    return selectedVoice;
  }

  function speak(text) {
    if (!voiceEnabled || !text || !synth) return;

    text = text.trim();

    if (!text) return;

    // Avoid reading placeholder messages
    if (text.includes('AI response service will be connected next')) {
      return;
    }

    if (!loadBengaliVoice()) {
      showVoiceStatus('বাংলা ভয়েস পাওয়া যায়নি');
      return;
    }

    synth.cancel();

    const utterance = new SpeechSynthesisUtterance(text);

    utterance.voice = selectedVoice;
    utterance.lang = 'bn-BD';
    utterance.rate = 0.92;
    utterance.pitch = 1.08;
    utterance.volume = 1;

    synth.speak(utterance);
  }

  // Voice status message
  function showVoiceStatus(message) {
    let status = document.getElementById('minhajVoiceStatus');

    if (!status) {
      status = document.createElement('div');
      status.id = 'minhajVoiceStatus';

      Object.assign(status.style, {
        position: 'fixed',
        bottom: '75px',
        right: '20px',
        background: '#071522',
        color: '#00dfff',
        padding: '10px 15px',
        border: '1px solid #00dfff',
        borderRadius: '10px',
        zIndex: '999999',
        fontSize: '13px'
      });

      document.body.appendChild(status);
    }

    status.textContent = message;

    setTimeout(() => {
      status.remove();
    }, 3000);
  }

  // Voice ON/OFF button
  function createVoiceButton() {
    if (document.getElementById('minhajVoiceButton')) return;

    const button = document.createElement('button');

    button.id = 'minhajVoiceButton';
    button.textContent = '🔊 Voice ON';

    Object.assign(button.style, {
      position: 'fixed',
      bottom: '20px',
      right: '20px',
      zIndex: '999999',
      padding: '12px 18px',
      border: '1px solid #00dfff',
      borderRadius: '12px',
      background: '#071522',
      color: '#00dfff',
      fontWeight: 'bold',
      cursor: 'pointer',
      boxShadow: '0 0 15px #00dfff33'
    });

    button.addEventListener('click', () => {
      voiceEnabled = !voiceEnabled;

      if (!voiceEnabled) {
        synth.cancel();
        button.textContent = '🔇 Voice OFF';
        showVoiceStatus('Voice বন্ধ');
      } else {
        button.textContent = '🔊 Voice ON';
        showVoiceStatus('Voice চালু');

        loadBengaliVoice();
      }
    });

    document.body.appendChild(button);
  }

  // Detect new AI replies
  function observeChat() {
    const chat = document.getElementById('chatBox');

    if (!chat) return;

    const observer = new MutationObserver(mutations => {
      if (!voiceEnabled) return;

      mutations.forEach(mutation => {
        mutation.addedNodes.forEach(node => {
          if (node.nodeType !== Node.ELEMENT_NODE) return;

          const replies = [];

          if (node.matches('.ai-message')) {
            replies.push(node);
          }

          node.querySelectorAll?.('.ai-message').forEach(reply => {
            replies.push(reply);
          });

          replies.forEach(reply => {
            if (lastSpoken.has(reply)) return;

            lastSpoken.add(reply);

            const text = reply.innerText || reply.textContent;
            speak(text);
          });
        });
      });
    });

    observer.observe(chat, {
      childList: true,
      subtree: true
    });
  }

  function initializeVoice() {
    createVoiceButton();
    loadBengaliVoice();
    observeChat();

    if (synth) {
      synth.onvoiceschanged = loadBengaliVoice;
    }

    console.log('MINHAJ AI Bengali Voice initialized');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeVoice);
  } else {
    initializeVoice();
  }

  // Public controls
  window.minhajSpeak = speak;

  window.minhajStopVoice = function () {
    synth.cancel();
  };

})();
