/*
 * Decompiled with CFR 0.152.
 */
package com.mlauncher.bootstrap.utils.fx;

import java.lang.reflect.Constructor;
import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.util.HashMap;
import java.util.Map;

public final class ReflectUtil {
    private static final Map<Class<?>, ThrowableGetter<?>> GETTERS = new HashMap();
    private static final Map<Class<?>, ThrowableSetter<?>> SETTERS = new HashMap();
    private static final ThrowableGetter<?> DEFAULT_GETTER = ReflectUtil::get;
    private static final ThrowableSetter<?> DEFAULT_SETTER = ReflectUtil::set;

    private ReflectUtil() {
    }

    public static Field getDeclaredField(Class<?> declaringClass, String name) throws NoSuchFieldException {
        Field field = declaringClass.getDeclaredField(name);
        field.setAccessible(true);
        return field;
    }

    public static Method getDeclaredMethod(Class<?> declaringClass, String name, Class<?> ... args) throws NoSuchMethodException {
        Method method = declaringClass.getDeclaredMethod(name, args);
        method.setAccessible(true);
        return method;
    }

    @SuppressWarnings({"unchecked", "rawtypes"})
    public static <T> void quietSet(Object instance, Field field, T value) {
        try {
            ThrowableSetter setter = SETTERS.getOrDefault(field.getType(), DEFAULT_SETTER);
            setter.set(field, instance, value);
        }
        catch (IllegalAccessException ex) {
            throw new IllegalStateException("Setter failure: " + instance.getClass() + "." + field.getName(), ex);
        }
    }

    public static <T> T quietGet(Object instance, Field field) {
        try {
            ThrowableGetter<?> getter = GETTERS.getOrDefault(field.getType(), DEFAULT_GETTER);
            return (T)getter.get(field, instance);
        }
        catch (IllegalAccessException ex) {
            throw new IllegalStateException("Getter failure: " + instance.getClass() + "." + field.getName(), ex);
        }
    }

    public static <T> T quietNew(Class<T> type, Class<?>[] argTypes, Object[] args) {
        try {
            Constructor<T> constructor = type.getDeclaredConstructor(argTypes);
            constructor.setAccessible(true);
            return constructor.newInstance(args);
        }
        catch (ReflectiveOperationException ex) {
            throw new IllegalStateException("Constructor failure: " + type.getName(), ex);
        }
    }

    public static <T> T quietInvoke(Class<?> type, Object instance, String name, Class<?>[] argTypes, Object[] args) {
        try {
            Method method = type.getDeclaredMethod(name, argTypes);
            method.setAccessible(true);
            return (T)method.invoke(instance, args);
        }
        catch (ReflectiveOperationException ex) {
            throw new IllegalStateException("Invoke failure: " + type.getName(), ex);
        }
    }

    public static void copyTo(Object from, Object to) {
        if (from == null || to == null) {
            return;
        }
        Class<?> type = to.getClass();
        if (!type.equals(from.getClass())) {
            return;
        }
        for (Field field : type.getDeclaredFields()) {
            if ((field.getModifiers() & 8) > 0) continue;
            field.setAccessible(true);
            Object value = ReflectUtil.quietGet(from, field);
            ReflectUtil.quietSet(to, field, value);
        }
    }

    @SuppressWarnings("unchecked")
    public static <X extends Throwable> void propagate(Throwable t) throws X {
        throw (X)t;
    }

    private static Object get(Field field, Object instance) throws IllegalAccessException {
        field.setAccessible(true);
        return field.get(instance);
    }

    private static void set(Field field, Object instance, Object value) throws IllegalAccessException {
        field.setAccessible(true);
        field.set(instance, value);
    }

    static {
        GETTERS.put(Boolean.TYPE, (f, o) -> f.getBoolean(o));
        GETTERS.put(Byte.TYPE, (f, o) -> f.getByte(o));
        GETTERS.put(Character.TYPE, (f, o) -> f.getChar(o));
        GETTERS.put(Short.TYPE, (f, o) -> f.getShort(o));
        GETTERS.put(Integer.TYPE, (f, o) -> f.getInt(o));
        GETTERS.put(Long.TYPE, (f, o) -> f.getLong(o));
        GETTERS.put(Float.TYPE, (f, o) -> f.getFloat(o));
        GETTERS.put(Double.TYPE, (f, o) -> f.getDouble(o));
        SETTERS.put(Boolean.TYPE, (f, o, v) -> f.setBoolean(o, (Boolean)v));
        SETTERS.put(Byte.TYPE, (f, o, v) -> f.setByte(o, (Byte)v));
        SETTERS.put(Character.TYPE, (f, o, v) -> f.setChar(o, (Character)v));
        SETTERS.put(Short.TYPE, (f, o, v) -> f.setShort(o, (Short)v));
        SETTERS.put(Integer.TYPE, (f, o, v) -> f.setInt(o, (Integer)v));
        SETTERS.put(Long.TYPE, (f, o, v) -> f.setLong(o, (Long)v));
        SETTERS.put(Float.TYPE, (f, o, v) -> f.setFloat(o, (Float)v));
        SETTERS.put(Double.TYPE, (f, o, v) -> f.setDouble(o, (Double)v));
    }

    static interface ThrowableSetter<T> {
        public void set(Field var1, Object var2, T var3) throws IllegalAccessException;
    }

    static interface ThrowableGetter<T> {
        public T get(Field var1, Object var2) throws IllegalAccessException;
    }
}
