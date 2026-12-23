// Loads ONLY the script for this page's role. The server refuses to send it to anyone who isn't signed in as that role.
const s = document.createElement('script'); s.src = '/portal/js/' + location.pathname.split('/')[2] + '.js'; document.body.append(s);
