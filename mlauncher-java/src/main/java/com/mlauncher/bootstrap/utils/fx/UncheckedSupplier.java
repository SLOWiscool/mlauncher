/*
 * Decompiled with CFR 0.152.
 */
package com.mlauncher.bootstrap.utils.fx;

import java.util.function.Supplier;
import com.mlauncher.bootstrap.utils.fx.ReflectUtil;

@FunctionalInterface
public interface UncheckedSupplier<T>
extends Supplier<T> {
    @Override
    default public T get() {
        try {
            return this.uncheckedGet();
        }
        catch (Throwable t) {
            ReflectUtil.propagate(t);
            return null;
        }
    }

    public T uncheckedGet() throws Throwable;
}
