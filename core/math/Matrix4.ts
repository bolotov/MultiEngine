import { Vector3 } from "./Vector3.ts";

/**
 * Matrix4: Affine transformation matrix for 3D rotations and translations.
 * Column-major order.
 */
export class Matrix4 {
  public elements: Float32Array;

  constructor() {
    this.elements = new Float32Array([
      1, 0, 0, 0,
      0, 1, 0, 0,
      0, 0, 1, 0,
      0, 0, 0, 1
    ]);
  }

  public clone(): Matrix4 {
    const m = new Matrix4();
    m.elements.set(this.elements);
    return m;
  }

  public set(e: ArrayLike<number>): this {
    this.elements.set(e);
    return this;
  }

  public multiply(b: Matrix4): this {
    const ae = this.elements, be = b.elements;
    const te = new Float32Array(16);
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) {
        let sum = 0;
        for (let k = 0; k < 4; k++) sum += ae[k * 4 + i] * be[j * 4 + k];
        te[j * 4 + i] = sum;
      }
    }
    this.elements.set(te);
    return this;
  }

  public makeTranslation(x: number, y: number, z: number): this {
    this.elements.set([1,0,0,0, 0,1,0,0, 0,0,1,0, x,y,z,1]);
    return this;
  }

  public makeRotationX(a: number): this {
    const c = Math.cos(a), s = Math.sin(a);
    this.elements.set([1,0,0,0, 0,c,s,0, 0,-s,c,0, 0,0,0,1]);
    return this;
  }

  public makeRotationY(a: number): this {
    const c = Math.cos(a), s = Math.sin(a);
    this.elements.set([c,0,-s,0, 0,1,0,0, s,0,c,0, 0,0,0,1]);
    return this;
  }

  public makeRotationZ(a: number): this {
    const c = Math.cos(a), s = Math.sin(a);
    this.elements.set([c,s,0,0, -s,c,0,0, 0,0,1,0, 0,0,0,1]);
    return this;
  }

  public makeRotationFromYXZ(euler: Vector3): this {
    const x = euler.x, y = euler.y, z = euler.z;
    const c1 = Math.cos(x), s1 = Math.sin(x);
    const c2 = Math.cos(y), s2 = Math.sin(y);
    const c3 = Math.cos(z), s3 = Math.sin(z);
    const te = this.elements;
    te[0] = c2 * c3 + s2 * s1 * s3; te[1] = c1 * s3; te[2] = -s2 * c3 + c2 * s1 * s3; te[3] = 0;
    te[4] = s2 * s1 * c3 - c2 * s3; te[5] = c1 * c3; te[6] = c2 * s1 * c3 + s2 * s3; te[7] = 0;
    te[8] = c1 * s2; te[9] = -s1; te[10] = c1 * c2; te[11] = 0;
    te[12] = 0; te[13] = 0; te[14] = 0; te[15] = 1;
    return this;
  }

  public makeRotationFromZXY(euler: Vector3): this {
    const x = euler.x, y = euler.y, z = euler.z;
    const c1 = Math.cos(x), s1 = Math.sin(x);
    const c2 = Math.cos(y), s2 = Math.sin(y);
    const c3 = Math.cos(z), s3 = Math.sin(z);
    const te = this.elements;
    te[0] = c2 * c3 - s1 * s2 * s3; te[1] = c2 * s3 + s1 * s2 * c3; te[2] = -c1 * s2; te[3] = 0;
    te[4] = -c1 * s3; te[5] = c1 * c3; te[6] = s1; te[7] = 0;
    te[8] = s2 * c3 + s1 * c2 * s3; te[9] = s2 * s3 - s1 * c2 * c3; te[10] = c1 * c2; te[11] = 0;
    te[12] = 0; te[13] = 0; te[14] = 0; te[15] = 1;
    return this;
  }

  public invertRotation(): this {
    const e = this.elements;
    let t = e[1]; e[1] = e[4]; e[4] = t;
    t = e[2]; e[2] = e[8]; e[8] = t;
    t = e[6]; e[6] = e[9]; e[9] = t;
    return this;
  }

  public getInverse(): Matrix4 {
    const te = this.elements, me = new Float32Array(16);
    const n11 = te[0], n12 = te[4], n13 = te[8], n14 = te[12], n21 = te[1], n22 = te[5], n23 = te[9], n24 = te[13], n31 = te[2], n32 = te[6], n33 = te[10], n34 = te[14], n41 = te[3], n42 = te[7], n43 = te[11], n44 = te[15];
    const t11 = n23 * n34 * n42 - n24 * n33 * n42 + n24 * n32 * n43 - n22 * n34 * n43 - n23 * n32 * n44 + n22 * n33 * n44;
    const t12 = n14 * n33 * n42 - n13 * n34 * n42 - n14 * n32 * n43 + n12 * n34 * n43 + n13 * n32 * n44 - n12 * n33 * n44;
    const t13 = n13 * n24 * n42 - n14 * n23 * n42 + n14 * n22 * n43 - n12 * n24 * n43 - n13 * n22 * n44 + n12 * n23 * n44;
    const t14 = n14 * n23 * n32 - n13 * n24 * n32 - n14 * n22 * n33 + n12 * n24 * n33 + n13 * n22 * n34 - n12 * n23 * n34;
    const det = n11 * t11 + n21 * t12 + n31 * t13 + n41 * t14;
    if (det === 0) return new Matrix4();
    const di = 1 / det;
    me[0] = t11 * di; me[4] = t12 * di; me[8] = t13 * di; me[12] = t14 * di;
    me[1] = (n24*n33*n41 - n23*n34*n41 - n24*n31*n43 + n21*n34*n43 + n23*n31*n44 - n21*n33*n44) * di;
    me[5] = (n13*n34*n41 - n14*n33*n41 + n14*n31*n43 - n11*n34*n43 - n13*n31*n44 + n11*n33*n44) * di;
    me[9] = (n14*n23*n41 - n13*n24*n41 - n14*n21*n43 + n11*n24*n43 + n13*n21*n44 - n11*n23*n44) * di;
    me[13] = (n13*n24*n31 - n14*n23*n31 + n14*n21*n33 - n11*n24*n33 - n13*n21*n34 + n11*n23*n34) * di;
    me[2] = (n22*n34*n41 - n24*n32*n41 + n24*n31*n42 - n21*n34*n42 - n22*n31*n44 + n21*n32*n44) * di;
    me[6] = (n14*n32*n41 - n12*n34*n41 - n14*n31*n42 + n11*n34*n42 + n12*n31*n44 - n11*n32*n44) * di;
    me[10] = (n12*n24*n41 - n14*n22*n41 + n14*n21*n42 - n11*n24*n42 - n12 * n21 * n44 + n11 * n22 * n44) * di;
    me[14] = (n14*n22*n31 - n12*n24*n31 - n14*n21*n32 + n11*n24*n32 + n12 * n21 * n34 - n11 * n22 * n34) * di;
    me[3] = (n23*n32*n41 - n22*n33*n41 - n23*n31*n42 + n21*n33*n42 + n22 * n31 * n43 - n21 * n32 * n43) * di;
    me[7] = (n12*n33*n41 - n13*n32*n41 + n13*n31*n42 - n11*n33*n42 - n12 * n31 * n43 + n11 * n32 * n43) * di;
    me[11] = (n13*n22*n41 - n12*n23*n41 - n13*n21*n42 + n11*n23*n42 + n12 * n21 * n43 - n11 * n22 * n43) * di;
    me[15] = (n12*n23*n31 - n13*n22*n31 + n13*n21*n32 - n11*n23*n32 - n12 * n21 * n33 + n11 * n22 * n33) * di;
    return new Matrix4().set(me);
  }

  public applyToVector3(v: Vector3): Vector3 {
    const e = this.elements, x = v.x, y = v.y, z = v.z;
    const w = 1 / (e[3]*x + e[7]*y + e[11]*z + e[15]);
    return new Vector3((e[0]*x + e[4]*y + e[8]*z + e[12])*w, (e[1]*x + e[5]*y + e[9]*z + e[13])*w, (e[2]*x + e[6]*y + e[10]*z + e[14])*w);
  }

  public makePerspective(fovy: number, aspect: number, near: number, far: number): this {
    const f = 1.0 / Math.tan(fovy / 2), r = 1 / (near - far);
    this.elements.set([ f/aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, far*r, -1, 0, 0, (near*far)*r, 0 ]);
    return this;
  }

  public makeOrthographic(left: number, right: number, top: number, bottom: number, near: number, far: number): this {
    const lr = 1 / (left - right), bt = 1 / (bottom - top), nf = 1 / (near - far);
    this.elements.set([ -2*lr, 0, 0, 0, 0, -2*bt, 0, 0, 0, 0, nf, 0, (left+right)*lr, (top+bottom)*bt, near*nf, 1 ]);
    return this;
  }
}
