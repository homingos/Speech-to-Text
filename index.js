class Index {
  constructor() {
    this.mediaRecorder = null;
    this.chunks = [];
    this.soundClips = document.querySelector(".sound-clips");

    this.init();
    this.startAudioCapture();
    this.stopAudioCapture();
  }

  init() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      console.error("getUserMedia not supported on your browser!");
      return;
    }

    navigator.mediaDevices.getUserMedia({ audio: true })
      .then((stream) => {
        this.mediaRecorder = new MediaRecorder(stream);

        this.mediaRecorder.ondataavailable = (e) => {
          this.chunks.push(e.data);
        };

        this.mediaRecorder.onstop = () => {
          const blob = new Blob(this.chunks, {
            type: "audio/ogg; codecs=opus"
          });
          this.chunks = [];

          this.transcribeAudioBlob(blob).then(transcript => {
            console.log(transcript)
          });
          const audioURL = URL.createObjectURL(blob);

          const clipContainer = document.createElement("article");
          const audio = document.createElement("audio");

          clipContainer.classList.add("clip");
          audio.controls = true;
          audio.src = audioURL;

          clipContainer.appendChild(audio);
          this.soundClips.appendChild(clipContainer);
        };
      })
      .catch((err) => {
        console.error("Error accessing microphone:", err);
      });
  }

  startAudioCapture() {
    const button = document.getElementById("recordButton");
    button.addEventListener("click", () => {
      if (this.mediaRecorder && this.mediaRecorder.state === "inactive") {
        this.mediaRecorder.start();
        console.log("Recording started");
      }
    });
  }

  stopAudioCapture() {
    const button = document.getElementById("stopButton");
    button.addEventListener("click", () => {
      if (this.mediaRecorder && this.mediaRecorder.state === "recording") {
        this.mediaRecorder.stop();
        console.log("Recording stopped");
      }
    });
  }
  arrayBufferToBase64(buffer) {
    let binary = "";
    const bytes = new Uint8Array(buffer);
    const chunkSize = 0x8000;
  
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
    }
  
    return btoa(binary);
  }
  
  async transcribeAudioBlob(audioBlob) {
    const arrayBuffer = await audioBlob.arrayBuffer();
    const base64Audio = this.arrayBufferToBase64(arrayBuffer);
  
    const body = {
      config: {
        encoding: "WEBM_OPUS",
        sampleRateHertz: 48000,
        languageCode: "en-US"
      },
      audio: {
        content: base64Audio
      }
    };
  
    const response = await fetch(
      "https://speech.googleapis.com/v1/speech:recognize?key=" + "AIzaSyBqYIwK8piyX_pehoJ0fNb1YSIM1QRfp-I",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      }
    );
  
    const json = await response.json();
    console.log("Google STT response:", json);

    const transcriptText = json.results?.map(r => r.alternatives[0].transcript).join(" ") || "No transcript";
    document.getElementById("transcript").innerText = transcriptText;
    return json;
  }
  
}

const index = new Index();
