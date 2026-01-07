async function sendEmail({ to, subject, html }) {
  console.log('--- Mock email sent ---');
  console.log('To:', to);
  console.log('Subject:', subject);
  console.log('HTML:', html);
  console.log('-----------------------');
  return true;
}

module.exports = { sendEmail };
