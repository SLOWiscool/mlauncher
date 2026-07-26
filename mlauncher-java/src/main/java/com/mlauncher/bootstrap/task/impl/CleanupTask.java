/*
 * Decompiled with CFR 0.152.
 */
package com.mlauncher.bootstrap.task.impl;

import java.nio.file.DirectoryStream;
import java.nio.file.Files;
import java.nio.file.Path;
import com.mlauncher.bootstrap.Log;
import com.mlauncher.bootstrap.task.Task;
import com.mlauncher.bootstrap.task.TaskContext;
import com.mlauncher.bootstrap.task.TaskResult;

public class CleanupTask
implements Task {
    @Override
    public String getName() {
        return "Cleanup";
    }

    @Override
    public TaskResult execute(TaskContext context) {
        DirectoryStream<Path> stream2;
        Path workingDirectory = context.getWorkingDirectory();
        Path launcherDirectory = context.getLauncherDirectory();
        Path[] oldFiles = new Path[]{workingDirectory.resolve("MLauncher.jar"), launcherDirectory.resolve("launcher.jar"), launcherDirectory.resolve("launcher.pack"), launcherDirectory.resolve("launcher.pack.lzma"), launcherDirectory.resolve("launcher.bps"), launcherDirectory.resolve("_IF_YOU_WANT_REINSTALL_LAUNCHER__DELETE_FILES_BELOW"), launcherDirectory.resolve("MLauncher.log"), launcherDirectory.resolve("MLauncher.data")};
        int deletedCount = 0;
        for (Path file : oldFiles) {
            try {
                if (!Files.deleteIfExists(file)) continue;
                ++deletedCount;
            }
            catch (Exception exception) {
                // empty catch block
            }
        }
        try {
            stream2 = Files.newDirectoryStream(workingDirectory, "*.tmp");
            try {
                for (Path file : stream2) {
                    try {
                        if (!Files.deleteIfExists(file)) continue;
                        ++deletedCount;
                    }
                    catch (Exception exception) {}
                }
            }
            finally {
                if (stream2 != null) {
                    stream2.close();
                }
            }
        }
        catch (Exception e2) {
        }
        try {
            stream2 = Files.newDirectoryStream(launcherDirectory, "patch-*.bin");
            try {
                for (Path file : stream2) {
                    try {
                        if (!Files.deleteIfExists(file)) continue;
                        ++deletedCount;
                    }
                    catch (Exception exception) {}
                }
            }
            finally {
                if (stream2 != null) {
                    stream2.close();
                }
            }
        }
        catch (Exception exception) {
            // empty catch block
        }
        if (deletedCount > 0) {
            Log.println("Cleaned up " + deletedCount + " legacy files");
        }
        return TaskResult.success("Cleaned up " + deletedCount + " files");
    }

    @Override
    public double getWeight() {
        return 0.5;
    }
}
