# Reporting a security problem

Please keep details out of public issues, pull requests and recordings. If this repository's Security tab offers **Report a vulnerability**, use that option. Otherwise, ask a maintainer for a private way to send the report. If you need to ask in public, share only the request for a contact.

## What to include

- Which edition you used, the website or the local app, and the version or commit if you know it.
- Your browser and operating system, including versions.
- What you expected, what happened and whose data or account could be affected.
- The shortest steps that reproduce the problem with made-up text, sample audio and dummy credentials.

Remove API keys, authorization codes, cookies and personal information from any screenshots or logs. A copied reel link contains the script and picture choices. Treat it like a copy of the script.

If a real key was exposed, revoke it with the provider and check the account for unexpected use. Leave the old key out of the report.

## When testing a fix

Use your own local copy. Keep the helper bound to the loopback address. Test online features with the substitutes in [tests/writer.spec.js](tests/writer.spec.js) and [tests/film.spec.js](tests/film.spec.js) so you can reproduce failures without a live account or paid requests.

Treat scripts, AI answers and remix links as untrusted input. Render user text with `textContent` and validate shared data before drawing it. Keep provider keys in memory and out of storage, URLs, files, logs and error messages.
