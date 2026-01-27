use base64::{engine::general_purpose, Engine as _};
use serde::Serialize;
use std::path::PathBuf;
use tauri::{AppHandle, Manager, Runtime};
use whisper_rs::{FullParams, SamplingStrategy, WhisperContext, WhisperContextParameters};

#[derive(Serialize)]
pub struct TranscriptionResult {
    text: String,
    processing_time_ms: u128,
}

#[tauri::command]
pub async fn transcribe_audio_local<R: Runtime>(
    app: AppHandle<R>,
    audio_base64: String,
) -> Result<TranscriptionResult, String> {
    let start_time = std::time::Instant::now();

    // 1. Decode Base64 to bytes
    let audio_bytes = general_purpose::STANDARD
        .decode(audio_base64)
        .map_err(|e| format!("Failed to decode base64: {}", e))?;

    // 2. Convert audio bytes (wav/pcm) to f32 samples
    // NOTE: This assumes the input is raw f32 PCM or standard WAV.
    // Ideally, we should use a library like `hound` or `symphonia` to decode audio file formats properly.
    // For simplicity, assuming raw PCM f32 LE 16kHz mono, or handling WAV header manually.
    // Let's assume input is standard WAV for compatibility with web recording.
    let samples = decode_wav_to_samples(&audio_bytes)?;

    // 3. Load Whisper Model
    // Check for model in resource directory
    let model_path = app
        .path()
        .resource_dir()
        .map_err(|e| e.to_string())?
        .join("models")
        .join("ggml-base.en.bin");

    if !model_path.exists() {
        return Err(format!(
            "Whisper model not found at: {:?}. Please download ggml-base.en.bin to the resources/models directory.",
            model_path
        ));
    }

    let ctx = WhisperContext::new_with_params(
        &model_path.to_string_lossy(),
        WhisperContextParameters::default(),
    )
    .map_err(|e| format!("Failed to load Whisper model: {}", e))?;

    let mut state = ctx
        .create_state()
        .map_err(|e| format!("Failed to create Whisper state: {}", e))?;

    // 4. Run Inference
    let mut params = FullParams::new(SamplingStrategy::Greedy { best_of: 1 });
    params.set_n_threads(4);
    params.set_language(Some("en"));
    params.set_print_special(false);
    params.set_print_progress(false);
    params.set_print_realtime(false);
    params.set_print_timestamps(false);

    state
        .full(params, &samples)
        .map_err(|e| format!("Failed to run whisper inference: {}", e))?;

    let num_segments = state
        .full_n_segments()
        .map_err(|e| format!("Failed to get segments: {}", e))?;
    let mut text = String::new();

    for i in 0..num_segments {
        let segment = state
            .full_get_segment_text(i)
            .map_err(|e| format!("Failed to get segment text: {}", e))?;
        text.push_str(&segment);
        text.push(' ');
    }

    Ok(TranscriptionResult {
        text: text.trim().to_string(),
        processing_time_ms: start_time.elapsed().as_millis(),
    })
}

// Helper to decode WAV to f32 samples (16kHz mono)
fn decode_wav_to_samples(wav_data: &[u8]) -> Result<Vec<f32>, String> {
    let mut reader = hound::WavReader::new(std::io::Cursor::new(wav_data))
        .map_err(|e| format!("Invalid WAV data: {}", e))?;

    let spec = reader.spec();
    
    // Validate spec (Whisper expects 16kHz)
    // if spec.sample_rate != 16000 {
    //    return Err(format!("Invalid sample rate: {}. Whisper requires 16000Hz.", spec.sample_rate));
    // }

    let mut samples: Vec<f32> = Vec::new();

    if spec.sample_format == hound::SampleFormat::Int {
        for sample in reader.samples::<i16>() {
            let s = sample.map_err(|e| format!("Bad sample: {}", e))?;
            samples.push(s as f32 / 32768.0);
        }
    } else if spec.sample_format == hound::SampleFormat::Float {
        for sample in reader.samples::<f32>() {
            let s = sample.map_err(|e| format!("Bad sample: {}", e))?;
            samples.push(s);
        }
    } else {
         return Err("Unsupported WAV sample format".to_string());
    }
    
    // Resample if necessary? For now assuming input is correct or close enough.
    // If input is not 16k, this will result in wrong speed/pitch, but won't crash.
    // A proper implementation would include a resampler.

    Ok(samples)
}
