# UI Access Control (ACL File)

## 🎯 Purpose

This guide explains how a deployment of LinOpenFactoryUi defines the **ACL functions** called by the `acl` rules of
its module configurations, through the **ACL file**.

The `acl` rules hide the pages, menu items, zones and actions that a user may not use. Their format, and the rules
accepted by each component, are described in the ACL documentation of
[lin-pulsar-core](https://github.com/linagora/lin-pulsar-core/blob/main/docs/acl.md) and
[LinPulsar](https://github.com/linagora/lin-pulsar/blob/main/docs/acl.md).

---

## 🧩 How It Works

The image has no ACL function of its own: a project cannot build its functions into it. lin-pulsar-core loads them
from the ACL file, a JavaScript file served with the SPA, at each page load: after the login, in parallel with the
module configuration files. It waits for the file before the lifecycle phases of the modules, so its functions are
registered before any page, menu item or zone of a module is added.

* A deployment changes its ACL functions by editing this file, without rebuilding the image or restarting the server:
  the change applies on the next page load.
* Without an ACL file, only the `hasRole` function of lin-pulsar-core is available
  (`["hasRole", "ADMIN", "AUDITOR"]`, read from the `roles` claim of `/auth/me`). A rule calling an unknown function
  hides its element.
* The default `config.json` of the image sets no ACL file.

---

## 📄 Mounting the File

Mount the file in the SPA directory of the image, and declare it in the mounted `config.json`:

```yaml
services:
  ui:
    image: linagora/lin-open-factory-ui
    volumes:
      - ./config.json:/app/spa/config.json:ro
      - ./acl.js:/app/spa/acl.js:ro
```

```json
{
  "aclFile": "acl.js"
}
```

| `config.json` entry | Description                                                                                         |
|---------------------|-----------------------------------------------------------------------------------------------------|
| `aclFile`           | Optional, none by default. Path of the ACL file, resolved against the root of the SPA, not the page |

* Edit the mounted file **in place**. A bind mount of a single file keeps the old file when an editor replaces it, as
  `sed -i` does, and a Kubernetes `subPath` mount is never updated: if the file gets replaced, mount a directory and
  point `aclFile` to the file in it.
* The UI server sends the JavaScript files (`.js`, `.mjs`) outside `/assets/`, such as the ACL file, with the
  `Cache-Control` of `index.html` (`cache.html` of [server-config.json](server-config.md#cache)), so that the browser
  does not keep an old version. It answers `404` when one of them is missing.
* The browser console logs `[LinPulsar Core] Failed to load ACL file: <file>`, followed by the error, in three cases:
  the file cannot be loaded, its default export has no `functions` object, or its `setup` throws or rejects (such as
  a failed API call). None of the functions of the file is then registered: the application still starts, and every
  element whose rule calls one of them is hidden until the next page load. With this message, check the error that
  follows it before the file itself: the file may well be served.

---

## ✍️ Format

The file is a JavaScript module that **imports nothing**: the browser cannot resolve `@linagora/lin-pulsar-core` from
it. Its default export holds the ACL functions and, optionally, a `setup` function:

```js
export default {
  // Optional: runs once per page load. The object it returns is merged into the user attributes.
  async setup({ user, httpClient }) {
    const { data } = await httpClient.get('/me/permissions');
    return { permissions: data };
  },
  // The ACL functions, indexed by the name used in the rules.
  functions: {
    isSuperAdmin: ({ user }) => user.attributes.permissions?.superAdmin === true,
    canManageGroup: ({ user }, id) => user.attributes.permissions?.groupIds?.includes(id) === true,
  },
};
```

* **`user`**, given to `setup` and to the functions, only holds `username` (the `sub` claim of `/auth/me`), `email`,
  `fullName` (the `name` claim), `roles` (the `roles` claim) and `attributes`. The other claims of `/auth/me` are not
  kept: `user.sub` or a custom claim is `undefined`, and a function reading it hides its element without any error.
  Load any other data in `setup` and return it, to read it in `user.attributes` (see the user attributes of
  [lin-pulsar-core](https://github.com/linagora/lin-pulsar-core/blob/main/docs/types-and-interfaces.md#user-attributes)).
* **`setup`** also receives the HTTP client of the SPA, whose base URL is `/backend`:
  `httpClient.get('/me/permissions')` calls the API through the UI server, with the access token of the user.
* **`functions`** receive `{ user, entity }`, then the arguments of the rule, always as strings. They must be
  synchronous and return a boolean: a function that throws an error, or returns anything else, such as a Promise,
  hides its element.
* A function of the file replaces a function of the same name, `hasRole` included, with a warning in the console.
* The format is described in the ACL documentation of
  [lin-pulsar-core](https://github.com/linagora/lin-pulsar-core/blob/main/docs/acl.md#31-acl-file).

---

## 🔐 Security

The ACL file runs as code of the page, with the privileges of the user: it can call the API and read the user data.

* It must be provided by the operator of the deployment, never be a file uploaded by a user (such as a file under
  `userContentPrefix`), and be served from the same origin as the SPA, never from an external URL.
* The [Content Security Policy](server-config.md#contentsecuritypolicy) of the UI server blocks the scripts of other
  origins with `script-src 'self'`. The option is not set by default: then nothing blocks them.
* The ACL rules only hide elements of the interface. The API still enforces the rights, whatever the file allows.
