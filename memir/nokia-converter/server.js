const express = require('express');
const multer = require('multer');
const ffmpeg = require('fluent-ffmpeg');
const path = require('path');
const fs = require('fs');
const os = require('os');

const app = express();
const PORT = 8080;

app.use(express.static('public'));
app.use(express.json());

const upload = multer({
  dest: path.join(os.tmpdir(), 'nokia-uploads/'),
  limits: { fileSize: 4 * 1024 * 1024 * 1024 }
});

const NOKIA_MODELS = {
  'nokia-3310': {
    name: 'Nokia 3310 (2017)',
    resolution: '240x320',
    width: 320,
    height: 240,
    fps: 15,
    videoBitrate: '800k',
    audioBitrate: '128k',
    audioSampleRate: 44100,
    format: '3gp',
    codec: 'mpeg4',
    audioCodec: 'aac',
    maxSize: 'ללא הגבלה'
  },
  'nokia-105': {
    name: 'Nokia 105 (2017)',
    resolution: '128x128',
    width: 128,
    height: 128,
    fps: 15,
    videoBitrate: '400k',
    audioBitrate: '96k',
    audioSampleRate: 44100,
    format: '3gp',
    codec: 'mpeg4',
    audioCodec: 'aac',
    maxSize: 'ללא הגבלה'
  },
  'nokia-215': {
    name: 'Nokia 215',
    resolution: '240x320',
    width: 320,
    height: 240,
    fps: 20,
    videoBitrate: '1000k',
    audioBitrate: '128k',
    audioSampleRate: 44100,
    format: '3gp',
    codec: 'h263',
    audioCodec: 'aac',
    maxSize: 'ללא הגבלה'
  },
  'nokia-225': {
    name: 'Nokia 225 (4G)',
    resolution: '240x320',
    width: 320,
    height: 240,
    fps: 24,
    videoBitrate: '1500k',
    audioBitrate: '192k',
    audioSampleRate: 44100,
    format: 'mp4',
    codec: 'libx264',
    audioCodec: 'aac',
    maxSize: 'ללא הגבלה'
  },
  'nokia-6300': {
    name: 'Nokia 6300 (4G)',
    resolution: '480x854',
    width: 854,
    height: 480,
    fps: 30,
    videoBitrate: '4000k',
    audioBitrate: '192k',
    audioSampleRate: 44100,
    format: 'mp4',
    codec: 'libx264',
    audioCodec: 'aac',
    maxSize: 'ללא הגבלה'
  },
  'nokia-8000': {
    name: 'Nokia 8000 (4G)',
    resolution: '480x854',
    width: 854,
    height: 480,
    fps: 30,
    videoBitrate: '5000k',
    audioBitrate: '192k',
    audioSampleRate: 44100,
    format: 'mp4',
    codec: 'libx264',
    audioCodec: 'aac',
    maxSize: 'ללא הגבלה'
  },
  'nokia-8110': {
    name: 'Nokia 8110 4G',
    resolution: '480x854',
    width: 854,
    height: 480,
    fps: 30,
    videoBitrate: '5000k',
    audioBitrate: '192k',
    audioSampleRate: 44100,
    format: 'mp4',
    codec: 'libx264',
    audioCodec: 'aac',
    maxSize: 'ללא הגבלה'
  },
  'nokia-1-3': {
    name: 'Nokia 1.3',
    resolution: '720x1280',
    width: 1280,
    height: 720,
    fps: 30,
    videoBitrate: '6000k',
    audioBitrate: '192k',
    audioSampleRate: 44100,
    format: 'mp4',
    codec: 'libx264',
    audioCodec: 'aac',
    maxSize: 'ללא הגבלה'
  },
  'nokia-2-3': {
    name: 'Nokia 2.3',
    resolution: '720x1520',
    width: 1520,
    height: 720,
    fps: 30,
    videoBitrate: '6000k',
    audioBitrate: '192k',
    audioSampleRate: 44100,
    format: 'mp4',
    codec: 'libx264',
    audioCodec: 'aac',
    maxSize: 'ללא הגבלה'
  },
  'nokia-3-2': {
    name: 'Nokia 3.2',
    resolution: '720x1520',
    width: 1520,
    height: 720,
    fps: 30,
    videoBitrate: '7000k',
    audioBitrate: '192k',
    audioSampleRate: 44100,
    format: 'mp4',
    codec: 'libx264',
    audioCodec: 'aac',
    maxSize: 'ללא הגבלה'
  },
  'nokia-4-2': {
    name: 'Nokia 4.2',
    resolution: '720x1520',
    width: 1520,
    height: 720,
    fps: 30,
    videoBitrate: '7000k',
    audioBitrate: '192k',
    audioSampleRate: 44100,
    format: 'mp4',
    codec: 'libx264',
    audioCodec: 'aac',
    maxSize: 'ללא הגבלה'
  },
  'nokia-5-3': {
    name: 'Nokia 5.3',
    resolution: '720x1560',
    width: 1560,
    height: 720,
    fps: 30,
    videoBitrate: '8000k',
    audioBitrate: '256k',
    audioSampleRate: 44100,
    format: 'mp4',
    codec: 'libx264',
    audioCodec: 'aac',
    maxSize: 'ללא הגבלה'
  },
  'nokia-5-4': {
    name: 'Nokia 5.4',
    resolution: '720x1560',
    width: 1560,
    height: 720,
    fps: 30,
    videoBitrate: '8000k',
    audioBitrate: '256k',
    audioSampleRate: 44100,
    format: 'mp4',
    codec: 'libx264',
    audioCodec: 'aac',
    maxSize: 'ללא הגבלה'
  },
  'nokia-6-2': {
    name: 'Nokia 6.2',
    resolution: '1080x2280',
    width: 2280,
    height: 1080,
    fps: 30,
    videoBitrate: '12000k',
    audioBitrate: '256k',
    audioSampleRate: 44100,
    format: 'mp4',
    codec: 'libx264',
    audioCodec: 'aac',
    maxSize: 'ללא הגבלה'
  },
  'nokia-7-2': {
    name: 'Nokia 7.2',
    resolution: '1080x2280',
    width: 2280,
    height: 1080,
    fps: 30,
    videoBitrate: '12000k',
    audioBitrate: '256k',
    audioSampleRate: 44100,
    format: 'mp4',
    codec: 'libx264',
    audioCodec: 'aac',
    maxSize: 'ללא הגבלה'
  },
  'nokia-8-3': {
    name: 'Nokia 8.3 5G',
    resolution: '1080x2400',
    width: 2400,
    height: 1080,
    fps: 60,
    videoBitrate: '15000k',
    audioBitrate: '320k',
    audioSampleRate: 48000,
    format: 'mp4',
    codec: 'libx264',
    audioCodec: 'aac',
    maxSize: 'ללא הגבלה'
  },
  'nokia-9-pv': {
    name: 'Nokia 9 PureView',
    resolution: '1440x2960',
    width: 2960,
    height: 1440,
    fps: 30,
    videoBitrate: '18000k',
    audioBitrate: '320k',
    audioSampleRate: 48000,
    format: 'mp4',
    codec: 'libx264',
    audioCodec: 'aac',
    maxSize: 'ללא הגבלה'
  },
  'nokia-x20': {
    name: 'Nokia X20',
    resolution: '1080x2400',
    width: 2400,
    height: 1080,
    fps: 60,
    videoBitrate: '15000k',
    audioBitrate: '320k',
    audioSampleRate: 48000,
    format: 'mp4',
    codec: 'libx264',
    audioCodec: 'aac',
    maxSize: 'ללא הגבלה'
  },
  'nokia-g10': {
    name: 'Nokia G10',
    resolution: '720x1600',
    width: 1600,
    height: 720,
    fps: 30,
    videoBitrate: '7000k',
    audioBitrate: '192k',
    audioSampleRate: 44100,
    format: 'mp4',
    codec: 'libx264',
    audioCodec: 'aac',
    maxSize: 'ללא הגבלה'
  },
  'nokia-g50': {
    name: 'Nokia G50',
    resolution: '720x1600',
    width: 1600,
    height: 720,
    fps: 60,
    videoBitrate: '10000k',
    audioBitrate: '256k',
    audioSampleRate: 48000,
    format: 'mp4',
    codec: 'libx264',
    audioCodec: 'aac',
    maxSize: 'ללא הגבלה'
  }
};

app.get('/api/models', (req, res) => {
  const models = Object.entries(NOKIA_MODELS).map(([id, model]) => ({
    id,
    ...model
  }));
  res.json(models);
});

const activeJobs = new Map();

app.post('/api/convert', upload.single('video'), (req, res) => {
  const modelId = req.body.model;
  const model = NOKIA_MODELS[modelId];

  if (!model) {
    return res.status(400).json({ error: 'Unknown Nokia model' });
  }

  if (!req.file) {
    return res.status(400).json({ error: 'No video file uploaded' });
  }

  const inputPath = req.file.path;
  const outputFilename = `nokia_${modelId}_${Date.now()}.${model.format}`;
  const outputPath = path.join(os.tmpdir(), outputFilename);
  const jobId = Date.now().toString();

  activeJobs.set(jobId, { status: 'converting', percent: 0, text: 'מתחיל...', outputPath, outputFilename, model });

  res.json({ jobId });

  const command = ffmpeg(inputPath)
    .videoCodec(model.codec)
    .audioCodec(model.audioCodec)
    .videoBitrate(model.videoBitrate)
    .audioBitrate(model.audioBitrate)
    .audioFrequency(model.audioSampleRate)
    .fps(model.fps)
    .format(model.format)
    .outputOptions([
      '-y',
      '-pix_fmt', 'yuv420p',
      '-preset', 'ultrafast',
      '-tune', 'fastdecode',
      '-threads', '0',
      '-movflags', '+faststart',
      '-fflags', '+genpts',
      '-max_muxing_queue_size', '1024',
      '-vf', `scale='min(${model.width},iw)':min'(${model.height},ih)':force_original_aspect_ratio=decrease,pad=${model.width}:${model.height}:(ow-iw)/2:(oh-ih)/2:black,setsar=1`
    ])
    .on('start', (cmdline) => {
      console.log('FFmpeg:', cmdline);
    })
    .on('progress', (progress) => {
      const pct = Math.round(progress.percent || 0);
      const job = activeJobs.get(jobId);
      if (job) {
        job.percent = pct;
        job.text = `${pct}% - ${progress.timemark || ''}`;
      }
    })
    .on('end', () => {
      const job = activeJobs.get(jobId);
      if (job) {
        job.status = 'done';
        job.percent = 100;
        job.text = 'הושלם!';
      }
      console.log(`Done! Output: ${outputPath}`);

      setTimeout(() => {
        try { fs.unlinkSync(inputPath); } catch(e) {}
      }, 2000);
    })
    .on('error', (err) => {
      console.error('FFmpeg error:', err.message);
      const job = activeJobs.get(jobId);
      if (job) {
        job.status = 'error';
        job.text = err.message;
      }
      try { fs.unlinkSync(inputPath); } catch(e) {}
      try { fs.unlinkSync(outputPath); } catch(e) {}
    })
    .save(outputPath);
});

app.get('/api/progress/:jobId', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  const interval = setInterval(() => {
    const job = activeJobs.get(req.params.jobId);
    if (!job) {
      res.write(`data: ${JSON.stringify({ status: 'error', text: 'Job not found' })}\n\n`);
      clearInterval(interval);
      res.end();
      return;
    }

    res.write(`data: ${JSON.stringify({ status: job.status, percent: job.percent, text: job.text })}\n\n`);

    if (job.status === 'done' || job.status === 'error') {
      clearInterval(interval);
      setTimeout(() => res.end(), 100);
    }
  }, 500);

  req.on('close', () => clearInterval(interval));
});

app.get('/api/download/:jobId', (req, res) => {
  const job = activeJobs.get(req.params.jobId);
  if (!job || job.status !== 'done') {
    return res.status(404).json({ error: 'File not ready' });
  }

  if (!fs.existsSync(job.outputPath)) {
    return res.status(404).json({ error: 'File expired' });
  }

  res.download(job.outputPath, job.outputFilename, (err) => {
    if (!err) {
      setTimeout(() => {
        try { fs.unlinkSync(job.outputPath); } catch(e) {}
        activeJobs.delete(req.params.jobId);
      }, 2000);
    }
  });
});

app.get('/api/info/:modelId', (req, res) => {
  const model = NOKIA_MODELS[req.params.modelId];
  if (!model) {
    return res.status(404).json({ error: 'Model not found' });
  }
  res.json(model);
});

app.listen(PORT, () => {
  console.log(`Nokia Video Converter running at http://localhost:${PORT}`);
});
