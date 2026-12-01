// Each public PDF has an in-site reader beside its original file.
module.exports = file => file.replace(/\.pdf$/i, ".read.html");
