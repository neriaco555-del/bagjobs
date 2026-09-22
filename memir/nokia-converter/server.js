const express = require('express');
const multer = require('multer');
const ffmpeg = require('fluent-ffmpeg');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { exec } = require('child_process');

const app = express();
const PORT = 8080;

app.use(express.static('public', { maxAge: 0 }));
app.use(express.json());

const BATCH_PARALLEL = Math.min(4, Math.max(1, Math.floor(os.cpus().length / 3)));

let hasVAAPI = false;
try {
  const { execSync } = require('child_process');
  const out = execSync('ffmpeg -hide_banner -encoders 2>&1', { timeout: 5000 }).toString();
  hasVAAPI = out.includes('h264_vaapi');
  if (hasVAAPI) {
    const devices = fs.readdirSync('/dev/dri').filter(f => f.startsWith('render'));
    hasVAAPI = devices.length > 0;
  }
} catch(e) {}
console.log(`VAAPI hardware encoding: ${hasVAAPI ? 'ENABLED' : 'DISABLED (CPU only)'}`);
console.log(`Batch parallel workers: ${BATCH_PARALLEL}`);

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
    codec: 'mpeg4',
    audioCodec: 'aac',
    maxSize: 'ללא הגבלה'
  },
  'nokia-225': {
    name: 'Nokia 225 (4G)',
    resolution: '240x320',
    width: 320,
    height: 240,
    fps: 15,
    videoBitrate: '500k',
    audioBitrate: '64k',
    audioSampleRate: 22050,
    format: '3gp',
    codec: 'mpeg4',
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

function buildConvertCommand(inputPath, outputPath, model) {
  const useVAAPI = hasVAAPI && model.codec === 'libx264';
  const baseOpts = ['-y', '-pix_fmt', 'yuv420p', '-threads', '0', '-r', String(model.fps)];
  if (model.format === 'mp4') {
    baseOpts.push('-movflags', '+faststart');
  }
  const cmd = ffmpeg(inputPath)
    .outputOptions(baseOpts);

  if (useVAAPI) {
    const hwScaleFilter = `scale=${model.width}:${model.height}:force_original_aspect_ratio=decrease,pad=${model.width}:${model.height}:(ow-iw)/2:(oh-ih)/2:black,setsar=1`;
    cmd.outputOptions([
      '-vaapi_device', '/dev/dri/renderD128',
      '-vf', `${hwScaleFilter},format=nv12,hwupload`,
      '-c:v', 'h264_vaapi',
      '-qp', '23',
      '-profile:v', '66',
      '-level', '30',
      '-bf', '0'
    ]);
  } else {
    const scaleFilter = model.codec === 'libx264'
      ? `scale=${model.width}:${model.height}:force_original_aspect_ratio=decrease,pad=${model.width}:${model.height}:(ow-iw)/2:(oh-ih)/2:black,setsar=1`
      : `scale=${model.width}:${model.height}`;
    const opts = [
      '-c:v', model.codec,
      '-vf', scaleFilter
    ];
    if (model.codec === 'libx264') {
      opts.push('-preset', 'ultrafast', '-crf', '23', '-profile:v', 'baseline', '-level', '30', '-bf', '0', '-refs', '2');
    } else {
      opts.push('-b:v', model.videoBitrate, '-g', String(model.fps * 2));
    }
    cmd.outputOptions(opts);
  }

  cmd.audioCodec(model.audioCodec)
    .audioBitrate(model.audioBitrate)
    .audioFrequency(model.audioSampleRate)
    .outputOptions(['-ac', '1'])
    .format(model.format);

  return cmd;
}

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

  const command = buildConvertCommand(inputPath, outputPath, model)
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

const batchUpload = multer({
  dest: path.join(os.tmpdir(), 'nokia-uploads/'),
  limits: { fileSize: 4 * 1024 * 1024 * 1024 }
});

const activeBatches = new Map();

app.post('/api/convert-batch', batchUpload.array('videos', 100), (req, res) => {
  const modelId = req.body.model;
  const folderName = req.body.folderName || 'converted_videos';
  const model = NOKIA_MODELS[modelId];

  if (!model) {
    return res.status(400).json({ error: 'Unknown Nokia model' });
  }

  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ error: 'No video files uploaded' });
  }

  const batchId = Date.now().toString();
  const batchDir = path.join(os.tmpdir(), `nokia-batch-${batchId}`);
  fs.mkdirSync(batchDir, { recursive: true });

  const jobs = req.files.map((file, i) => ({
    id: `${batchId}-${i}`,
    inputPath: file.path,
    originalName: file.originalname,
    outputPath: path.join(batchDir, `${path.parse(file.originalname).name}.${model.format}`),
    status: 'queued',
    percent: 0,
    text: 'ממתין...'
  }));

  const batch = {
    status: 'converting',
    folderName,
    totalFiles: jobs.length,
    completedFiles: 0,
    failedFiles: 0,
    jobs,
    batchDir,
    zipPath: path.join(os.tmpdir(), `nokia-batch-${batchId}.zip`),
    model
  };

  activeBatches.set(batchId, batch);
  res.json({ batchId, totalFiles: jobs.length });

  runBatchConversion(batchId);
});

function runBatchConversion(batchId) {
  const batch = activeBatches.get(batchId);
  if (!batch) return;

  let idx = 0;
  let running = 0;

  function convertNext() {
    while (running < BATCH_PARALLEL && idx < batch.jobs.length) {
      const job = batch.jobs[idx++];
      running++;
      job.status = 'converting';
      job.percent = 0;

      const model = batch.model;

      buildConvertCommand(job.inputPath, job.outputPath, model)
        .on('start', (cmdline) => {
          console.log(`[Batch ${batchId}] FFmpeg ${job.originalName}: ${cmdline}`);
        })
        .on('progress', (progress) => {
          job.percent = Math.round(progress.percent || 0);
          job.text = `${job.percent}% - ${progress.timemark || ''}`;
        })
        .on('end', () => {
          console.log(`[Batch ${batchId}] Done: ${job.originalName}`);
          job.status = 'done';
          job.percent = 100;
          job.text = 'הושלם!';
          batch.completedFiles++;
          running--;
          try { fs.unlinkSync(job.inputPath); } catch(e) {}
          convertNext();
          if (running === 0 && idx >= batch.jobs.length) {
            batch.status = 'zipping';
            createBatchZip(batchId);
          }
        })
        .on('error', (err) => {
          console.error(`[Batch ${batchId}] Error ${job.originalName}: ${err.message}`);
          job.status = 'error';
          job.text = err.message;
          batch.failedFiles++;
          running--;
          try { fs.unlinkSync(job.inputPath); } catch(e) {}
          try { fs.unlinkSync(job.outputPath); } catch(e) {}
          convertNext();
          if (running === 0 && idx >= batch.jobs.length) {
            batch.status = 'zipping';
            createBatchZip(batchId);
          }
        })
        .save(job.outputPath);
    }

    if (idx >= batch.jobs.length && running === 0) {
      batch.status = 'zipping';
      createBatchZip(batchId);
    }
  }

  convertNext();
}

function createBatchZip(batchId) {
  const batch = activeBatches.get(batchId);
  if (!batch) return;

  const zipFolderName = batch.folderName.replace(/[^a-zA-Z0-9\u0590-\u05FF_-]/g, '_');
  const cmd = `cd "${batch.batchDir}" && zip -r "${batch.zipPath}" .`;

  exec(cmd, (err) => {
    const batch2 = activeBatches.get(batchId);
    if (!batch2) return;

    if (err) {
      console.error(`[Batch ${batchId}] Zip error:`, err.message);
      batch2.status = 'error';
      batch2.error = err.message;
    } else {
      batch2.status = 'done';
      batch2.percent = 100;
      batch2.text = 'הושלם!';

      batch2.jobs.forEach(job => {
        try { fs.unlinkSync(job.outputPath); } catch(e) {}
      });
      try { fs.rmSync(batch2.batchDir, { recursive: true, force: true }); } catch(e) {}
    }
  });
}

app.get('/api/progress-batch/:batchId', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  const interval = setInterval(() => {
    const batch = activeBatches.get(req.params.batchId);
    if (!batch) {
      res.write(`data: ${JSON.stringify({ status: 'error', text: 'Batch not found' })}\n\n`);
      clearInterval(interval);
      res.end();
      return;
    }

    const currentJob = batch.jobs.find(j => j.status === 'converting') || batch.jobs.find(j => j.status === 'queued');

    const payload = {
      status: batch.status,
      totalFiles: batch.totalFiles,
      completedFiles: batch.completedFiles,
      failedFiles: batch.failedFiles,
      currentFile: currentJob ? currentJob.originalName : null,
      currentPercent: currentJob ? currentJob.percent : 0,
      currentText: currentJob ? currentJob.text : '',
      overallPercent: Math.round(((batch.completedFiles + batch.failedFiles) / batch.totalFiles) * 100),
      jobs: batch.jobs.map(j => ({
        name: j.originalName,
        status: j.status,
        percent: j.percent,
        text: j.text
      }))
    };

    if (batch.status === 'zipping') {
      payload.overallPercent = 100;
      payload.currentText = 'אורז קבצים...';
    }

    res.write(`data: ${JSON.stringify(payload)}\n\n`);

    if (batch.status === 'done' || batch.status === 'error') {
      clearInterval(interval);
      setTimeout(() => res.end(), 100);
    }
  }, 500);

  req.on('close', () => clearInterval(interval));
});

app.get('/api/download-batch/:batchId', (req, res) => {
  const batch = activeBatches.get(req.params.batchId);
  if (!batch || batch.status !== 'done') {
    return res.status(404).json({ error: 'Batch not ready' });
  }

  if (!fs.existsSync(batch.zipPath)) {
    return res.status(404).json({ error: 'Zip file expired' });
  }

  const zipName = `${batch.folderName || 'converted'}.zip`;

  res.download(batch.zipPath, zipName, (err) => {
    if (!err) {
      setTimeout(() => {
        try { fs.unlinkSync(batch.zipPath); } catch(e) {}
        activeBatches.delete(req.params.batchId);
      }, 5000);
    }
  });
});

const server = app.listen(PORT, () => {
  console.log(`Nokia Video Converter running at http://localhost:${PORT}`);
});

// Big uploads over slow Wi-Fi can take many minutes. Node's default
// requestTimeout (408 with an EMPTY body) would kill them mid-upload,
// and would also cut long SSE progress streams. Disable both timeouts.
server.requestTimeout = 0;
server.headersTimeout = 0;
