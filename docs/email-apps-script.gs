const SECRET = 'PASTE_THE_SAME_SECRET_AS_EMAIL_API_KEY'

function doPost(e) {
  const data = JSON.parse(e.postData.contents)
  if (data.secret !== SECRET) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false })).setMimeType(ContentService.MimeType.JSON)
  }
  MailApp.sendEmail({
    to: data.to,
    subject: data.subject,
    htmlBody: data.html,
    body: data.text,
    name: data.name || 'Snappo',
  })
  return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON)
}
