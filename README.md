# Dr. Jigneshkumar P. Desai: personal website

PCB design and prototyping, power electronics solutions, robotics engineering, and teaching.

Live site: https://djignesh02.github.io

## Pages
- `index.html` home, services, research, students, books, all publications
- `cv.html` CV with a Download PDF button (generated, do not edit by hand)
- `gallery.html` photos and video, `videos.html` YouTube lessons, `enquiry.html` contact form
- `chat.js` the small help chat on every page (edit its ANSWERS list to change replies)

## How the CV and publication list update themselves
`.github/workflows/update-site.yml` runs `scripts/update_site.py` every Monday, and also whenever `data/profile.json` changes. It pulls your works from ORCID (0000-0002-4985-1960), adds what you keep by hand in `data/profile.json`, and rebuilds the publication list on the home page and `cv.html`.

To add something ORCID doesn't have (a new book, a conference paper without a DOI, a new student, new metrics), edit `data/profile.json` on GitHub and commit. To run the update right away: Actions tab → "Update publications and CV" → Run workflow.

Google Scholar has no public API and blocks automated access, so new papers reach the site through ORCID. Turn on ORCID's Crossref and DataCite auto-update so papers with a DOI are added to ORCID automatically.

## Enquiry form
The form sends to jpd.fetr@gmail.com through FormSubmit (formsubmit.co). The first submission sends a one-time activation email to that address; click the link in it once to start receiving enquiries.

## Monthly headline
`headline.js` changes the home-page headline on the 1st of every month (India time). Edit its `HEADLINES` list to change the wording; there is one entry per month.

## Achievement details
Achievement cards and the patents/funding cards open a pop-up with full details and a shareable link (for example `index.html#detail-icci-2025`). Edit the `DETAILS` list in `details.js` to change them, and add `data-detail="your-id"` to any card to make it clickable.

## Seminar and class registrations, blog updates by email
`register.html` takes registrations. Setup for automatic blog-update emails: `newsletter/SETUP.md`.
