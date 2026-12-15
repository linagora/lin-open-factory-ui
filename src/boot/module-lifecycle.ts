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
import { appConfig } from './config';
import { defineBoot } from '#q-app';

/**
 * Application bootstrapping entry point.
 *
 * Delegates the whole Module Federation setup to the corelib: the remotes, module configuration files and extra zone
 * files declared in the application configuration are registered and loaded, and all lifecycle phases are executed
 * sequentially for each module.
 *
 * When the configuration sets an ACL file (`aclFile`), it is resolved against the root of the application and loaded
 * before the lifecycle phases: its `setup` runs, with the user set by the `auth` boot file, and its ACL functions are
 * registered.
 *
 * The boot process is asynchronous and blocks application startup until all lifecycle phases have been completed.
 *
 * @param boot - The framework-provided boot context; the router is used to register module routes.
 * @returns Resolves once all modules have completed every lifecycle phase.
 */
export default defineBoot(async ({ router }): Promise<void> => {
  await linPulsarModuleFederation.init({
    router,
    remotes: appConfig.remotes,
    modules: appConfig.modules,
    extraZones: appConfig.extraZones,
    aclFile: appConfig.aclFile
      ? new URL(appConfig.aclFile, window.location.origin).href
      : undefined,
  });
});
