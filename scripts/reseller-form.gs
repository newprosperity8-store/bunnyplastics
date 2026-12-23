/**
 * Paste this at the bottom of the Google Apps Script behind the reseller form.
 *
 * The website signs every application with a secret that is never sent to the browser. openApplication()
 * returns the application only if that signature is right, not expired and not used before, and null otherwise.
 * The secret lives in Project Settings > Script Properties, as RESELLER_FORM_SECRET. Never write it in the code.
 *
 * In doPost, use it in place of the old apiKey check:
 *
 *   var data = openApplication(JSON.parse(e.postData.contents));
 *   if (!data) return refuseApplication();
 */

/** More than this many applications in one hour are refused, so nobody can flood the sheet. */
var MAX_APPLICATIONS_PER_HOUR = 60;

var DOCUMENTS = ['mayorsPermit', 'dtiRegistration', 'businessPermit'];
var DOCUMENT_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'application/pdf'];
/** 10 MB, as the longer text a file is sent as. */
var MAX_DOCUMENT_LENGTH = 14000000;

function openApplication(request) {
  var secret = PropertiesService.getScriptProperties().getProperty('RESELLER_FORM_SECRET');
  var parts = String((request && request.pass) || '').split('.');
  if (!secret || parts.length !== 2) return null;

  var signature = Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(parts[0], secret)).replace(/=+$/, '');
  if (signature !== parts[1]) return null;

  var padded = parts[0] + '==='.slice((parts[0].length + 3) % 4);
  var pass = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(padded)).getDataAsString('UTF-8'));
  if (Date.now() > pass.expires) return null;

  var files = readDocuments(request.files);
  if (!files) return null;

  // One at a time, so the same pass cannot slip through twice
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var cache = CacheService.getScriptCache();
    var hour = 'applications-' + Math.floor(Date.now() / 3600000);
    var count = Number(cache.get(hour) || 0);
    if (cache.get(pass.id) || count >= MAX_APPLICATIONS_PER_HOUR) return null;
    cache.put(pass.id, 'used', 3600);
    cache.put(hour, String(count + 1), 3600);
  } finally {
    lock.releaseLock();
  }

  // Same names as before, so the rest of the script does not change. Only the files come from the browser itself.
  var data = pass.application;
  data.files = files;
  return data;
}

/** The three documents, or null if one is missing, too big or not a photo or PDF. */
function readDocuments(sent) {
  var files = {};
  for (var i = 0; i < DOCUMENTS.length; i++) {
    var file = sent && sent[DOCUMENTS[i]];
    if (!file || typeof file.data !== 'string' || !file.data || file.data.length > MAX_DOCUMENT_LENGTH) return null;
    if (DOCUMENT_TYPES.indexOf(file.mimeType) === -1) return null;
    files[DOCUMENTS[i]] = {
      data: file.data,
      mimeType: file.mimeType,
      name: String(file.name || DOCUMENTS[i]).replace(/[^\w .()-]/g, '_').slice(-100)
    };
  }
  return files;
}

function refuseApplication() {
  return ContentService.createTextOutput(JSON.stringify({ status: 'error', message: 'Not accepted' }))
    .setMimeType(ContentService.MimeType.JSON);
}
