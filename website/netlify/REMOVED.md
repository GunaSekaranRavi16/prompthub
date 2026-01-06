Netlify support removed

This folder previously contained Netlify configuration and serverless functions.
Netlify has been intentionally removed from the project per developer request.

Files under `netlify/functions` have been disabled and now return HTTP 410.

To fully delete this folder from the repository, remove it with your git client:

    git rm -r netlify && git commit -m "Remove Netlify support"
