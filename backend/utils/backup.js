const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');
const archiver = require('archiver');
const unzipper = require('unzipper');

// Shared: writes all collections as separate JSON entries into the given archive
async function appendCollectionsToArchive(archive) {
  const db = mongoose.connection.db;
  const collections = await db.listCollections().toArray();
  for (const col of collections) {
    const data = await db.collection(col.name).find({}).toArray();
    archive.append(JSON.stringify(data, null, 2), { name: `${col.name}.json` });
  }
}

/**
 * Performs a database backup by exporting each collection to its own JSON file,
 * zipped together, and saved to backupPath on disk. Used by Auto Backup.
 */
// async function performBackup(backupPath) {
//   if (!backupPath) throw new Error('Backup path is required');

//   if (!fs.existsSync(backupPath)) {
//     fs.mkdirSync(backupPath, { recursive: true });
//   }

//   const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
//   const zipFileName = `db-backup-${timestamp}.zip`;
//   const outputPath = path.join(backupPath, zipFileName);

//   const output = fs.createWriteStream(outputPath);
//   const archive = archiver('zip', { zlib: { level: 9 } });

//   return new Promise((resolve, reject) => {
//     output.on('close', () => resolve(outputPath));
//     archive.on('error', (err) => reject(err));
//     archive.pipe(output);
//     appendCollectionsToArchive(archive).then(() => archive.finalize()).catch(reject);
//   });
// }

async function performBackup(backupPath) {
  if (!backupPath) throw new Error('Backup path is required');

  const resolvedPath = path.isAbsolute(backupPath)
    ? backupPath
    : path.join(require('os').homedir(), 'Desktop', backupPath);

  if (!fs.existsSync(resolvedPath)) {
    fs.mkdirSync(resolvedPath, { recursive: true });
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const zipFileName = `db-backup-${timestamp}.zip`;
  const outputPath = path.join(resolvedPath, zipFileName);

  const output = fs.createWriteStream(outputPath);
  const archive = archiver('zip', { zlib: { level: 9 } });

  return new Promise((resolve, reject) => {
    output.on('close', () => resolve(outputPath));
    archive.on('error', (err) => reject(err));
    archive.pipe(output);
    appendCollectionsToArchive(archive).then(() => archive.finalize()).catch(reject);
  });
}
/**
 * Creates a zip buffer (in memory) for browser download. Used by Manual Backup.
 */
async function createBackupBuffer() {
  const archive = archiver('zip', { zlib: { level: 9 } });
  const chunks = [];

  return new Promise((resolve, reject) => {
    archive.on('data', (chunk) => chunks.push(chunk));
    archive.on('end', () => resolve(Buffer.concat(chunks)));
    archive.on('error', (err) => reject(err));
    appendCollectionsToArchive(archive).then(() => archive.finalize()).catch(reject);
  });
}

/**
 * Restores the database from a zip backup file.
 */
async function performRestore(filePath) {
  const absolutePath = path.resolve(filePath);
  if (!fs.existsSync(absolutePath)) throw new Error('Backup file not found at: ' + absolutePath);

  const directory = await unzipper.Open.file(absolutePath);
  const db = mongoose.connection.db;
  if (!db) throw new Error('Database connection not established');

  for (const file of directory.files) {
    if (file.path.endsWith('.json')) {
      const collectionName = path.basename(file.path, '.json');
      const buffer = await file.buffer();
      const documents = JSON.parse(buffer.toString());

      if (documents && Array.isArray(documents) && documents.length > 0) {
        await db.collection(collectionName).deleteMany({});

        const formattedDocs = documents.map(doc => {
          const newDoc = { ...doc };
          if (doc._id) {
            newDoc._id = new mongoose.Types.ObjectId(doc._id);
          } else if (doc.id) {
            newDoc._id = new mongoose.Types.ObjectId(doc.id);
            delete newDoc.id;
          }
          return newDoc;
        });

        await db.collection(collectionName).insertMany(formattedDocs);
        console.log(`[restore] Successfully restored ${formattedDocs.length} documents to ${collectionName}`);
      }
    }
  }
}

module.exports = { performBackup, createBackupBuffer, performRestore };