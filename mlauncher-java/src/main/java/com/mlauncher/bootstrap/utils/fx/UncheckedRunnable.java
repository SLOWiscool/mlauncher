/*
 * Decompiled with CFR 0.152.
 */
package com.mlauncher.bootstrap.utils.fx;

import com.mlauncher.bootstrap.utils.fx.ReflectUtil;

@FunctionalInterface
public interface UncheckedRunnable
extends Runnable {
    @Override
    default public void run() {
        try {
            this.uncheckedRun();
        }
        catch (Throwable t) {
            ReflectUtil.propagate(t);
        }
    }

    public void uncheckedRun() throws Throwable;
}
