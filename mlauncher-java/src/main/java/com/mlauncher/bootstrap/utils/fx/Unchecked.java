/*
 * Decompiled with CFR 0.152.
 */
package com.mlauncher.bootstrap.utils.fx;

import java.util.function.Supplier;
import com.mlauncher.bootstrap.utils.fx.UncheckedRunnable;
import com.mlauncher.bootstrap.utils.fx.UncheckedSupplier;

public class Unchecked {
    public static void run(UncheckedRunnable runnable) {
        runnable.run();
    }

    public static <T> Supplier<T> supply(UncheckedSupplier<T> supplier) {
        return supplier;
    }
}
