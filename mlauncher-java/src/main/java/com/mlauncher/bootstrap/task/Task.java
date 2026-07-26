/*
 * Decompiled with CFR 0.152.
 */
package com.mlauncher.bootstrap.task;

import com.mlauncher.bootstrap.task.TaskContext;
import com.mlauncher.bootstrap.task.TaskResult;

public interface Task {
    public String getName();

    public TaskResult execute(TaskContext var1) throws Exception;

    default public double getWeight() {
        return 1.0;
    }
}
