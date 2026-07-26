/*
 * Decompiled with CFR 0.152.
 */
package com.mlauncher.bootstrap.task;

public class TaskResult {
    private final boolean success;
    private final String message;
    private final Exception exception;

    private TaskResult(boolean success, String message, Exception exception) {
        this.success = success;
        this.message = message;
        this.exception = exception;
    }

    public static TaskResult success() {
        return new TaskResult(true, null, null);
    }

    public static TaskResult success(String message) {
        return new TaskResult(true, message, null);
    }

    public static TaskResult failure(String message) {
        return new TaskResult(false, message, null);
    }

    public static TaskResult failure(String message, Exception exception) {
        return new TaskResult(false, message, exception);
    }

    public boolean isSuccess() {
        return this.success;
    }

    public String getMessage() {
        return this.message;
    }

    public Exception getException() {
        return this.exception;
    }
}
