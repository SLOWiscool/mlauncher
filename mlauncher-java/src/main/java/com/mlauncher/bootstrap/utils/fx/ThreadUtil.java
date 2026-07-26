/*
 * Decompiled with CFR 0.152.
 */
package com.mlauncher.bootstrap.utils.fx;

import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ScheduledExecutorService;
import java.util.function.Supplier;
import com.mlauncher.bootstrap.utils.fx.ThreadPoolFactory;

public class ThreadUtil {
    private static final ScheduledExecutorService scheduledService = ThreadPoolFactory.newScheduledThreadPool("SKL misc");

    public static <T> CompletableFuture<T> run(Supplier<T> action) {
        return CompletableFuture.supplyAsync(action, scheduledService);
    }
}
