/*
 * Decompiled with CFR 0.152.
 */
package com.mlauncher.bootstrap.task.impl;

import com.mlauncher.bootstrap.Log;
import com.mlauncher.bootstrap.task.Task;
import com.mlauncher.bootstrap.task.TaskContext;
import com.mlauncher.bootstrap.task.TaskResult;
import com.mlauncher.bootstrap.utils.JavaVersion;
import com.mlauncher.bootstrap.utils.fx.JFXInjection;

public class DependencyTask
implements Task {
    @Override
    public String getName() {
        return "Dependency Download";
    }

    @Override
    public TaskResult execute(TaskContext context) {
        if (JavaVersion.get() >= 9) {
            JFXInjection.setController(context.getUserInterface().getController());
            JFXInjection.getLocalDependencies();
            Log.println("Dependencies downloaded successfully");
            return TaskResult.success("JavaFX dependencies downloaded");
        }
        Log.println("Skipping dependency download for Java 8");
        return TaskResult.success("No dependencies needed for Java 8");
    }

    @Override
    public double getWeight() {
        return 2.0;
    }
}
