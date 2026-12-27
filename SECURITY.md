# Security Policy

## Reporting a vulnerability

Please report security issues privately through GitHub's **Report a vulnerability** form (the repository's _Security_ tab) rather than in a public issue.

Include what you found, how to reproduce it, and the affected app and commit.

## Scope

The apps run inside the Contentful web app with the permissions of the signed-in user, and store JSON that front ends later render. Reports of particular interest:

- Input that makes an editor store a value outside its documented shape (for example a spacing value that is not a plain CSS length), which a front end might write into a stylesheet unescaped.
- Pasted table data that causes script execution in the editor.
- Anything that lets an app read or write more than the field it is assigned to.

## Supported versions

Only the `main` branch receives fixes.
