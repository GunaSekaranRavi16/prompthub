// Netlify function removed. This project no longer uses Netlify functions.
// Original implementation archived here for reference.
exports.handler = async function (event, context) {
    return {
        statusCode: 410,
        body: JSON.stringify({ error: 'Netlify functions removed' })
    };
};
