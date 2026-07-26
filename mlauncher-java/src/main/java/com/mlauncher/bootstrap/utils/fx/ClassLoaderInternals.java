/*
 * Decompiled with CFR 0.152.
 */
package com.mlauncher.bootstrap.utils.fx;

import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.net.URL;
import java.util.Collections;
import java.util.List;
import com.mlauncher.bootstrap.utils.JavaVersion;
import com.mlauncher.bootstrap.utils.fx.ReflectUtil;

public class ClassLoaderInternals {
    public static Object getUcp() throws ReflectiveOperationException {
        Class<?> clsClassLoaders = Class.forName("jdk.internal.loader.ClassLoaders");
        Object appClassLoader = clsClassLoaders.getDeclaredMethod("appClassLoader", new Class[0]).invoke(null, new Object[0]);
        Class<?> ucpOwner = appClassLoader.getClass();
        if (JavaVersion.get() >= 16) {
            ucpOwner = ucpOwner.getSuperclass();
        }
        Field fieldUCP = ReflectUtil.getDeclaredField(ucpOwner, "ucp");
        return fieldUCP.get(appClassLoader);
    }

    public static List<URL> getUcpPathList(Object ucp) throws ReflectiveOperationException {
        if (ucp == null) {
            return Collections.emptyList();
        }
        Class<?> ucpClass = ucp.getClass();
        Field path = ReflectUtil.getDeclaredField(ucpClass, "path");
        return (List)path.get(ucp);
    }

    public static void appendToUcpPath(Object ucp, URL url) throws ReflectiveOperationException {
        if (ucp == null) {
            return;
        }
        Class<?> ucpClass = ucp.getClass();
        Method addURL = ReflectUtil.getDeclaredMethod(ucpClass, "addURL", URL.class);
        addURL.invoke(ucp, url);
    }
}
