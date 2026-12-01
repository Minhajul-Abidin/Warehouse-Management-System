package com.inventory.inventory_management.crm;

import java.util.Arrays;
import java.util.Random;

/**
 * Small K-Means clustering (k-means++ start, several restarts, keeps the best run).
 * Uses a fixed seed so the same data always gives the same segments.
 */
final class KMeans {

    final int[] labels;
    final double[][] centroids;
    final double inertia;

    private KMeans(int[] labels, double[][] centroids, double inertia) {
        this.labels = labels;
        this.centroids = centroids;
        this.inertia = inertia;
    }

    static KMeans fit(double[][] x, int k, int restarts, int maxIterations, long seed) {
        if (x.length == 0 || k < 1) {
            return new KMeans(new int[0], new double[0][], 0);
        }
        k = Math.min(k, x.length);
        Random random = new Random(seed);
        KMeans best = null;
        for (int r = 0; r < restarts; r++) {
            double[][] c = initPlusPlus(x, k, random);
            int[] labels = new int[x.length];
            Arrays.fill(labels, -1);
            for (int it = 0; it < maxIterations; it++) {
                boolean changed = false;
                for (int i = 0; i < x.length; i++) {
                    int nearest = nearest(x[i], c);
                    if (nearest != labels[i]) {
                        labels[i] = nearest;
                        changed = true;
                    }
                }
                if (!changed) {
                    break;
                }
                c = recompute(x, labels, c);
            }
            double inertia = 0;
            for (int i = 0; i < x.length; i++) {
                inertia += distance2(x[i], c[labels[i]]);
            }
            if (best == null || inertia < best.inertia) {
                best = new KMeans(labels, c, inertia);
            }
        }
        return best;
    }

    /** k-means++: spread the starting centroids out, which gives better and more stable clusters. */
    private static double[][] initPlusPlus(double[][] x, int k, Random random) {
        double[][] c = new double[k][];
        c[0] = x[random.nextInt(x.length)].clone();
        double[] d2 = new double[x.length];
        for (int j = 1; j < k; j++) {
            double sum = 0;
            for (int i = 0; i < x.length; i++) {
                double best = Double.MAX_VALUE;
                for (int m = 0; m < j; m++) {
                    best = Math.min(best, distance2(x[i], c[m]));
                }
                d2[i] = best;
                sum += best;
            }
            int pick = 0;
            if (sum > 0) {
                double target = random.nextDouble() * sum;
                double acc = 0;
                for (int i = 0; i < x.length; i++) {
                    acc += d2[i];
                    if (acc >= target) {
                        pick = i;
                        break;
                    }
                }
            } else {
                pick = random.nextInt(x.length);
            }
            c[j] = x[pick].clone();
        }
        return c;
    }

    private static double[][] recompute(double[][] x, int[] labels, double[][] old) {
        int k = old.length;
        int dims = x[0].length;
        double[][] sums = new double[k][dims];
        int[] counts = new int[k];
        for (int i = 0; i < x.length; i++) {
            counts[labels[i]]++;
            for (int d = 0; d < dims; d++) {
                sums[labels[i]][d] += x[i][d];
            }
        }
        double[][] c = new double[k][];
        for (int j = 0; j < k; j++) {
            if (counts[j] == 0) {
                c[j] = old[j].clone(); // empty cluster: keep its previous centre
            } else {
                c[j] = new double[dims];
                for (int d = 0; d < dims; d++) {
                    c[j][d] = sums[j][d] / counts[j];
                }
            }
        }
        return c;
    }

    static int nearest(double[] point, double[][] c) {
        int best = 0;
        double bestDistance = Double.MAX_VALUE;
        for (int j = 0; j < c.length; j++) {
            double d = distance2(point, c[j]);
            if (d < bestDistance) {
                bestDistance = d;
                best = j;
            }
        }
        return best;
    }

    private static double distance2(double[] a, double[] b) {
        double s = 0;
        for (int d = 0; d < a.length; d++) {
            double diff = a[d] - b[d];
            s += diff * diff;
        }
        return s;
    }
}
