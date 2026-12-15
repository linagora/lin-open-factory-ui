/*
 * Copyright (C) 2026 Linagora
 *
 * This program is free software: you can redistribute it and/or modify it under the terms of the GNU Affero General
 * Public License as published by the Free Software Foundation, either version 3 of the License, or (at your option)
 * any later version, provided you comply with the Additional Terms applicable for LinOpenFactoryUi software by
 * LINAGORA pursuant to Section 7 of the GNU Affero General Public License, subsections (b), (c), and (e), pursuant to
 * which these Appropriate Legal Notices must notably (i) retain the display of the "LinID™" trademark/logo at the top
 * of the interface window, the display of the “You are using the Open Source and free version of LinID™, powered by
 * Linagora © 2009–2013. Contribute to LinID R&D by subscribing to an Enterprise offer!” infobox and in the e-mails
 * sent with the Program, notice appended to any type of outbound messages (e.g. e-mail and meeting requests) as well
 * as in the LinOpenFactoryUi user interface, (ii) retain all hypertext links between LinOpenFactoryUi
 * and https://linid.org/, as well as between LINAGORA and LINAGORA.com, and (iii) refrain from infringing LINAGORA
 * intellectual property rights over its trademarks and commercial brands. Other Additional Terms apply, see
 * <http://www.linagora.com/licenses/> for more details.
 *
 * This program is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even the implied
 * warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the GNU Affero General Public License for more
 * details.
 *
 * You should have received a copy of the GNU Affero General Public License and its applicable Additional Terms for
 * LinOpenFactoryUi along with this program. If not, see <http://www.gnu.org/licenses/> for the GNU Affero
 * General Public License version 3 and <http://www.linagora.com/licenses/> for the Additional Terms applicable to the
 * LinOpenFactoryUi software.
 */

import { linPulsarModuleFederation } from '@linagora/lin-pulsar-core';
import { appConfig } from 'src/boot/config';
import boot from 'src/boot/module-lifecycle';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@linagora/lin-pulsar-core', () => ({
  linPulsarModuleFederation: { init: vi.fn() },
}));
vi.mock('src/boot/config', () => ({ appConfig: {} }));

const router = { name: 'router' };
const remotes = [{ name: 'LinPulsar', entry: '/lin-pulsar/mf-manifest.json' }];
const modules = ['/modules/AccountsPage.json'];
const extraZones = ['/zones/extra.json'];

/**
 * Runs the boot file with the given `aclFile` in the configuration and returns the options given to `init`.
 * @param {string | undefined} aclFile - The `aclFile` of the configuration, removed when `undefined`.
 * @returns {Promise<object>} The options given to `linPulsarModuleFederation.init`.
 */
const initOptionsWith = async (aclFile) => {
  if (aclFile === undefined) {
    delete appConfig.aclFile;
  } else {
    appConfig.aclFile = aclFile;
  }
  await boot({ router });
  return linPulsarModuleFederation.init.mock.calls[0][0];
};

describe('Test boot: module-lifecycle', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.happyDOM.setURL('https://lof.example/some/page');
    Object.assign(appConfig, { remotes, modules, extraZones });
  });

  it('should resolve an absolute aclFile against the origin', async () => {
    expect((await initOptionsWith('/custom/acl.js')).aclFile).toBe(
      'https://lof.example/custom/acl.js'
    );
  });

  it('should resolve a relative aclFile against the root, not the current page', async () => {
    expect((await initOptionsWith('acl.js')).aclFile).toBe(
      'https://lof.example/acl.js'
    );
  });

  it('should load no ACL file when aclFile is absent', async () => {
    expect((await initOptionsWith(undefined)).aclFile).toBeUndefined();
  });

  it('should load no ACL file when aclFile is empty', async () => {
    expect((await initOptionsWith('')).aclFile).toBeUndefined();
  });

  it('should pass the router, remotes, modules and extraZones to init', async () => {
    expect(await initOptionsWith(undefined)).toEqual(
      expect.objectContaining({ router, remotes, modules, extraZones })
    );
  });
});
