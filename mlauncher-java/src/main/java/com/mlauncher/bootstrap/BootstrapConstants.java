/*
 * Decompiled with CFR 0.152.
 */
package com.mlauncher.bootstrap;

import com.skmedix.bootstrap.internal.semver.Version;
import java.net.URL;
import com.mlauncher.bootstrap.utils.URLUtils;

public class BootstrapConstants {
    private static final Version version = Version.parse("1.0.0+build.0");
    private static final URL[] MIRROR_LIST = new URL[]{URLUtils.constantURL("https://files.skmedix.pl/servers.json"), URLUtils.constantURL("https://s1.skmedix.pl/servers.json"), URLUtils.constantURL("https://s2.skmedix.pl/servers.json"), URLUtils.constantURL("https://s3.skmedix.pl/servers.json")};

    public static URL[] getMirrorList() {
        return MIRROR_LIST;
    }

    public static Version getVersion() {
        return version;
    }

    public static String getVersionName() {
        return version.toString();
    }
}
