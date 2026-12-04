(module
  (type (;0;) (func (param i32)))
  (type (;1;) (func (param i32 i32) (result i32)))
  (type (;2;) (func))
  (type (;3;) (func (param i32 i32 i32 i32)))
  (type (;4;) (func (param i32 i32)))
  (type (;5;) (func (param i32) (result i32)))
  (type (;6;) (func (result i32)))
  (type (;7;) (func (param i32 i32 i64)))
  (type (;8;) (func (param i32 i32) (result i64)))
  (type (;9;) (func (param i32 i32 i32)))
  (type (;10;) (func (param i32 i32 i32 i32 i32 i32 i32 i32 i32 i32 i32 i32)))
  (import "env" "abort" (func (;0;) (type 3)))
  (func (;1;) (type 0) (param i32)
    local.get 0
    i32.eqz
    if  ;; label = @1
      return
    end
    global.get 8
    local.get 0
    i32.const 20
    i32.sub
    local.tee 0
    i32.load offset=4
    i32.const 3
    i32.and
    i32.eq
    if  ;; label = @1
      local.get 0
      call 13
      global.get 4
      i32.const 1
      i32.add
      global.set 4
    end)
  (func (;2;) (type 6) (result i32)
    (local i32 i32 i32)
    block  ;; label = @1
      block  ;; label = @2
        block  ;; label = @3
          block  ;; label = @4
            global.get 3
            br_table 0 (;@4;) 1 (;@3;) 2 (;@2;) 3 (;@1;)
          end
          i32.const 1
          global.set 3
          i32.const 0
          global.set 4
          call 12
          global.get 7
          global.set 6
          global.get 4
          return
        end
        global.get 8
        i32.eqz
        local.set 1
        global.get 6
        i32.load offset=4
        i32.const -4
        i32.and
        local.set 0
        loop  ;; label = @3
          local.get 0
          global.get 7
          i32.ne
          if  ;; label = @4
            local.get 0
            global.set 6
            local.get 1
            local.get 0
            i32.load offset=4
            local.tee 2
            i32.const 3
            i32.and
            i32.ne
            if  ;; label = @5
              local.get 0
              local.get 2
              i32.const -4
              i32.and
              local.get 1
              i32.or
              i32.store offset=4
              i32.const 0
              global.set 4
              local.get 0
              i32.const 20
              i32.add
              call 7
              global.get 4
              return
            end
            local.get 0
            i32.load offset=4
            i32.const -4
            i32.and
            local.set 0
            br 1 (;@3;)
          end
        end
        i32.const 0
        global.set 4
        call 12
        global.get 7
        global.get 6
        i32.load offset=4
        i32.const -4
        i32.and
        i32.eq
        if  ;; label = @3
          i32.const 34356
          local.set 0
          loop  ;; label = @4
            local.get 0
            i32.const 34356
            i32.lt_u
            if  ;; label = @5
              local.get 0
              i32.load
              call 1
              local.get 0
              i32.const 4
              i32.add
              local.set 0
              br 1 (;@4;)
            end
          end
          global.get 6
          i32.load offset=4
          i32.const -4
          i32.and
          local.set 0
          loop  ;; label = @4
            local.get 0
            global.get 7
            i32.ne
            if  ;; label = @5
              local.get 1
              local.get 0
              i32.load offset=4
              local.tee 2
              i32.const 3
              i32.and
              i32.ne
              if  ;; label = @6
                local.get 0
                local.get 2
                i32.const -4
                i32.and
                local.get 1
                i32.or
                i32.store offset=4
                local.get 0
                i32.const 20
                i32.add
                call 7
              end
              local.get 0
              i32.load offset=4
              i32.const -4
              i32.and
              local.set 0
              br 1 (;@4;)
            end
          end
          global.get 9
          local.set 0
          global.get 7
          global.set 9
          local.get 0
          global.set 7
          local.get 1
          global.set 8
          local.get 0
          i32.load offset=4
          i32.const -4
          i32.and
          global.set 6
          i32.const 2
          global.set 3
        end
        global.get 4
        return
      end
      global.get 6
      local.tee 0
      global.get 7
      i32.ne
      if  ;; label = @2
        local.get 0
        i32.load offset=4
        local.tee 1
        i32.const -4
        i32.and
        global.set 6
        global.get 8
        i32.eqz
        local.get 1
        i32.const 3
        i32.and
        i32.ne
        if  ;; label = @3
          i32.const 0
          i32.const 1184
          i32.const 229
          i32.const 20
          call 0
          unreachable
        end
        local.get 0
        i32.const 34356
        i32.lt_u
        if  ;; label = @3
          local.get 0
          i32.const 0
          i32.store offset=4
          local.get 0
          i32.const 0
          i32.store offset=8
        else
          global.get 1
          local.get 0
          i32.load
          i32.const -4
          i32.and
          i32.const 4
          i32.add
          i32.sub
          global.set 1
          local.get 0
          i32.const 4
          i32.add
          call 11
        end
        i32.const 10
        return
      end
      global.get 7
      global.get 7
      i32.store offset=4
      global.get 7
      global.get 7
      i32.store offset=8
      i32.const 0
      global.set 3
    end
    i32.const 0)
  (func (;3;) (type 4) (param i32 i32)
    (local i32 i32 i32 i32)
    local.get 1
    i32.load
    local.tee 3
    i32.const 1
    i32.and
    i32.eqz
    if  ;; label = @1
      i32.const 0
      i32.const 1056
      i32.const 268
      i32.const 14
      call 0
      unreachable
    end
    local.get 3
    i32.const -4
    i32.and
    local.tee 3
    i32.const 12
    i32.lt_u
    if  ;; label = @1
      i32.const 0
      i32.const 1056
      i32.const 270
      i32.const 14
      call 0
      unreachable
    end
    local.get 3
    i32.const 256
    i32.lt_u
    if (result i32)  ;; label = @1
      local.get 3
      i32.const 4
      i32.shr_u
    else
      i32.const 31
      i32.const 1073741820
      local.get 3
      local.get 3
      i32.const 1073741820
      i32.ge_u
      select
      local.tee 3
      i32.clz
      i32.sub
      local.tee 4
      i32.const 7
      i32.sub
      local.set 2
      local.get 3
      local.get 4
      i32.const 4
      i32.sub
      i32.shr_u
      i32.const 16
      i32.xor
    end
    local.tee 3
    i32.const 16
    i32.lt_u
    local.get 2
    i32.const 23
    i32.lt_u
    i32.and
    i32.eqz
    if  ;; label = @1
      i32.const 0
      i32.const 1056
      i32.const 284
      i32.const 14
      call 0
      unreachable
    end
    local.get 1
    i32.load offset=8
    local.set 5
    local.get 1
    i32.load offset=4
    local.tee 4
    if  ;; label = @1
      local.get 4
      local.get 5
      i32.store offset=8
    end
    local.get 5
    if  ;; label = @1
      local.get 5
      local.get 4
      i32.store offset=4
    end
    local.get 1
    local.get 0
    local.get 2
    i32.const 4
    i32.shl
    local.get 3
    i32.add
    i32.const 2
    i32.shl
    i32.add
    local.tee 1
    i32.load offset=96
    i32.eq
    if  ;; label = @1
      local.get 1
      local.get 5
      i32.store offset=96
      local.get 5
      i32.eqz
      if  ;; label = @2
        local.get 0
        local.get 2
        i32.const 2
        i32.shl
        i32.add
        local.tee 1
        i32.load offset=4
        i32.const -2
        local.get 3
        i32.rotl
        i32.and
        local.set 3
        local.get 1
        local.get 3
        i32.store offset=4
        local.get 3
        i32.eqz
        if  ;; label = @3
          local.get 0
          local.get 0
          i32.load
          i32.const -2
          local.get 2
          i32.rotl
          i32.and
          i32.store
        end
      end
    end)
  (func (;4;) (type 4) (param i32 i32)
    (local i32 i32 i32 i32 i32)
    local.get 1
    i32.eqz
    if  ;; label = @1
      i32.const 0
      i32.const 1056
      i32.const 201
      i32.const 14
      call 0
      unreachable
    end
    local.get 1
    i32.load
    local.tee 3
    i32.const 1
    i32.and
    i32.eqz
    if  ;; label = @1
      i32.const 0
      i32.const 1056
      i32.const 203
      i32.const 14
      call 0
      unreachable
    end
    local.get 1
    i32.const 4
    i32.add
    local.get 1
    i32.load
    i32.const -4
    i32.and
    i32.add
    local.tee 4
    i32.load
    local.tee 2
    i32.const 1
    i32.and
    if  ;; label = @1
      local.get 0
      local.get 4
      call 3
      local.get 1
      local.get 3
      i32.const 4
      i32.add
      local.get 2
      i32.const -4
      i32.and
      i32.add
      local.tee 3
      i32.store
      local.get 1
      i32.const 4
      i32.add
      local.get 1
      i32.load
      i32.const -4
      i32.and
      i32.add
      local.tee 4
      i32.load
      local.set 2
    end
    local.get 3
    i32.const 2
    i32.and
    if  ;; label = @1
      local.get 1
      i32.const 4
      i32.sub
      i32.load
      local.tee 1
      i32.load
      local.tee 6
      i32.const 1
      i32.and
      i32.eqz
      if  ;; label = @2
        i32.const 0
        i32.const 1056
        i32.const 221
        i32.const 16
        call 0
        unreachable
      end
      local.get 0
      local.get 1
      call 3
      local.get 1
      local.get 6
      i32.const 4
      i32.add
      local.get 3
      i32.const -4
      i32.and
      i32.add
      local.tee 3
      i32.store
    end
    local.get 4
    local.get 2
    i32.const 2
    i32.or
    i32.store
    local.get 3
    i32.const -4
    i32.and
    local.tee 2
    i32.const 12
    i32.lt_u
    if  ;; label = @1
      i32.const 0
      i32.const 1056
      i32.const 233
      i32.const 14
      call 0
      unreachable
    end
    local.get 4
    local.get 1
    i32.const 4
    i32.add
    local.get 2
    i32.add
    i32.ne
    if  ;; label = @1
      i32.const 0
      i32.const 1056
      i32.const 234
      i32.const 14
      call 0
      unreachable
    end
    local.get 4
    i32.const 4
    i32.sub
    local.get 1
    i32.store
    local.get 2
    i32.const 256
    i32.lt_u
    if (result i32)  ;; label = @1
      local.get 2
      i32.const 4
      i32.shr_u
    else
      i32.const 31
      i32.const 1073741820
      local.get 2
      local.get 2
      i32.const 1073741820
      i32.ge_u
      select
      local.tee 2
      i32.clz
      i32.sub
      local.tee 3
      i32.const 7
      i32.sub
      local.set 5
      local.get 2
      local.get 3
      i32.const 4
      i32.sub
      i32.shr_u
      i32.const 16
      i32.xor
    end
    local.tee 2
    i32.const 16
    i32.lt_u
    local.get 5
    i32.const 23
    i32.lt_u
    i32.and
    i32.eqz
    if  ;; label = @1
      i32.const 0
      i32.const 1056
      i32.const 251
      i32.const 14
      call 0
      unreachable
    end
    local.get 0
    local.get 5
    i32.const 4
    i32.shl
    local.get 2
    i32.add
    i32.const 2
    i32.shl
    i32.add
    i32.load offset=96
    local.set 3
    local.get 1
    i32.const 0
    i32.store offset=4
    local.get 1
    local.get 3
    i32.store offset=8
    local.get 3
    if  ;; label = @1
      local.get 3
      local.get 1
      i32.store offset=4
    end
    local.get 0
    local.get 5
    i32.const 4
    i32.shl
    local.get 2
    i32.add
    i32.const 2
    i32.shl
    i32.add
    local.get 1
    i32.store offset=96
    local.get 0
    local.get 0
    i32.load
    i32.const 1
    local.get 5
    i32.shl
    i32.or
    i32.store
    local.get 0
    local.get 5
    i32.const 2
    i32.shl
    i32.add
    local.tee 0
    local.get 0
    i32.load offset=4
    i32.const 1
    local.get 2
    i32.shl
    i32.or
    i32.store offset=4)
  (func (;5;) (type 2)
    (local i32 i32)
    memory.size
    local.tee 1
    i32.const 0
    i32.le_s
    if (result i32)  ;; label = @1
      i32.const 1
      local.get 1
      i32.sub
      memory.grow
      i32.const 0
      i32.lt_s
    else
      i32.const 0
    end
    if  ;; label = @1
      unreachable
    end
    i32.const 34368
    i32.const 0
    i32.store
    i32.const 35936
    i32.const 0
    i32.store
    loop  ;; label = @1
      local.get 0
      i32.const 23
      i32.lt_u
      if  ;; label = @2
        local.get 0
        i32.const 2
        i32.shl
        i32.const 34368
        i32.add
        i32.const 0
        i32.store offset=4
        i32.const 0
        local.set 1
        loop  ;; label = @3
          local.get 1
          i32.const 16
          i32.lt_u
          if  ;; label = @4
            local.get 0
            i32.const 4
            i32.shl
            local.get 1
            i32.add
            i32.const 2
            i32.shl
            i32.const 34368
            i32.add
            i32.const 0
            i32.store offset=96
            local.get 1
            i32.const 1
            i32.add
            local.set 1
            br 1 (;@3;)
          end
        end
        local.get 0
        i32.const 1
        i32.add
        local.set 0
        br 1 (;@1;)
      end
    end
    i32.const 34368
    i32.const 35940
    memory.size
    i64.extend_i32_s
    i64.const 16
    i64.shl
    call 10
    i32.const 34368
    global.set 0)
  (func (;6;) (type 0) (param i32)
    (local i32)
    local.get 0
    i32.load offset=4
    i32.const -4
    i32.and
    local.tee 1
    i32.eqz
    if  ;; label = @1
      local.get 0
      i32.load offset=8
      i32.eqz
      local.get 0
      i32.const 34356
      i32.lt_u
      i32.and
      i32.eqz
      if  ;; label = @2
        i32.const 0
        i32.const 1184
        i32.const 128
        i32.const 18
        call 0
        unreachable
      end
      return
    end
    local.get 0
    i32.load offset=8
    local.tee 0
    i32.eqz
    if  ;; label = @1
      i32.const 0
      i32.const 1184
      i32.const 132
      i32.const 16
      call 0
      unreachable
    end
    local.get 1
    local.get 0
    i32.store offset=8
    local.get 0
    local.get 1
    local.get 0
    i32.load offset=4
    i32.const 3
    i32.and
    i32.or
    i32.store offset=4)
  (func (;7;) (type 0) (param i32)
    block  ;; label = @1
      block  ;; label = @2
        block  ;; label = @3
          block  ;; label = @4
            block  ;; label = @5
              local.get 0
              i32.const 8
              i32.sub
              i32.load
              br_table 0 (;@5;) 1 (;@4;) 2 (;@3;) 3 (;@2;) 4 (;@1;)
            end
            return
          end
          return
        end
        return
      end
      local.get 0
      i32.load
      call 1
      return
    end
    unreachable)
  (func (;8;) (type 1) (param i32 i32) (result i32)
    (local i32)
    local.get 1
    i32.const 256
    i32.lt_u
    if  ;; label = @1
      local.get 1
      i32.const 4
      i32.shr_u
      local.set 1
    else
      local.get 1
      i32.const 536870910
      i32.lt_u
      if  ;; label = @2
        local.get 1
        i32.const 1
        i32.const 27
        local.get 1
        i32.clz
        i32.sub
        i32.shl
        i32.add
        i32.const 1
        i32.sub
        local.set 1
      end
      local.get 1
      i32.const 31
      local.get 1
      i32.clz
      i32.sub
      local.tee 2
      i32.const 4
      i32.sub
      i32.shr_u
      i32.const 16
      i32.xor
      local.set 1
      local.get 2
      i32.const 7
      i32.sub
      local.set 2
    end
    local.get 1
    i32.const 16
    i32.lt_u
    local.get 2
    i32.const 23
    i32.lt_u
    i32.and
    i32.eqz
    if  ;; label = @1
      i32.const 0
      i32.const 1056
      i32.const 334
      i32.const 14
      call 0
      unreachable
    end
    local.get 0
    local.get 2
    i32.const 2
    i32.shl
    i32.add
    i32.load offset=4
    i32.const -1
    local.get 1
    i32.shl
    i32.and
    local.tee 1
    if (result i32)  ;; label = @1
      local.get 0
      local.get 1
      i32.ctz
      local.get 2
      i32.const 4
      i32.shl
      i32.add
      i32.const 2
      i32.shl
      i32.add
      i32.load offset=96
    else
      local.get 0
      i32.load
      i32.const -1
      local.get 2
      i32.const 1
      i32.add
      i32.shl
      i32.and
      local.tee 1
      if (result i32)  ;; label = @2
        local.get 0
        local.get 1
        i32.ctz
        local.tee 1
        i32.const 2
        i32.shl
        i32.add
        i32.load offset=4
        local.tee 2
        i32.eqz
        if  ;; label = @3
          i32.const 0
          i32.const 1056
          i32.const 347
          i32.const 18
          call 0
          unreachable
        end
        local.get 0
        local.get 2
        i32.ctz
        local.get 1
        i32.const 4
        i32.shl
        i32.add
        i32.const 2
        i32.shl
        i32.add
        i32.load offset=96
      else
        i32.const 0
      end
    end)
  (func (;9;) (type 1) (param i32 i32) (result i32)
    (local i32 i32 i32)
    local.get 1
    i32.const 1073741820
    i32.gt_u
    if  ;; label = @1
      i32.const 1120
      i32.const 1056
      i32.const 461
      i32.const 29
      call 0
      unreachable
    end
    local.get 0
    local.get 1
    i32.const 12
    i32.le_u
    if (result i32)  ;; label = @1
      i32.const 12
    else
      local.get 1
      i32.const 19
      i32.add
      i32.const -16
      i32.and
      i32.const 4
      i32.sub
    end
    local.tee 3
    call 8
    local.tee 1
    i32.eqz
    if  ;; label = @1
      local.get 3
      i32.const 256
      i32.ge_u
      if (result i32)  ;; label = @2
        local.get 3
        i32.const 536870910
        i32.lt_u
        if (result i32)  ;; label = @3
          local.get 3
          i32.const 1
          i32.const 27
          local.get 3
          i32.clz
          i32.sub
          i32.shl
          i32.add
          i32.const 1
          i32.sub
        else
          local.get 3
        end
      else
        local.get 3
      end
      i32.const 4
      local.get 0
      i32.load offset=1568
      memory.size
      local.tee 1
      i32.const 16
      i32.shl
      i32.const 4
      i32.sub
      i32.ne
      i32.shl
      i32.add
      i32.const 65535
      i32.add
      i32.const -65536
      i32.and
      i32.const 16
      i32.shr_u
      local.set 2
      local.get 1
      local.get 2
      local.get 1
      local.get 2
      i32.gt_s
      select
      memory.grow
      i32.const 0
      i32.lt_s
      if  ;; label = @2
        local.get 2
        memory.grow
        i32.const 0
        i32.lt_s
        if  ;; label = @3
          unreachable
        end
      end
      local.get 0
      local.get 1
      i32.const 16
      i32.shl
      memory.size
      i64.extend_i32_s
      i64.const 16
      i64.shl
      call 10
      local.get 0
      local.get 3
      call 8
      local.tee 1
      i32.eqz
      if  ;; label = @2
        i32.const 0
        i32.const 1056
        i32.const 499
        i32.const 16
        call 0
        unreachable
      end
    end
    local.get 3
    local.get 1
    i32.load
    i32.const -4
    i32.and
    i32.gt_u
    if  ;; label = @1
      i32.const 0
      i32.const 1056
      i32.const 501
      i32.const 14
      call 0
      unreachable
    end
    local.get 0
    local.get 1
    call 3
    local.get 1
    i32.load
    local.set 4
    local.get 3
    i32.const 4
    i32.add
    i32.const 15
    i32.and
    if  ;; label = @1
      i32.const 0
      i32.const 1056
      i32.const 361
      i32.const 14
      call 0
      unreachable
    end
    local.get 4
    i32.const -4
    i32.and
    local.get 3
    i32.sub
    local.tee 2
    i32.const 16
    i32.ge_u
    if  ;; label = @1
      local.get 1
      local.get 3
      local.get 4
      i32.const 2
      i32.and
      i32.or
      i32.store
      local.get 1
      i32.const 4
      i32.add
      local.get 3
      i32.add
      local.tee 3
      local.get 2
      i32.const 4
      i32.sub
      i32.const 1
      i32.or
      i32.store
      local.get 0
      local.get 3
      call 4
    else
      local.get 1
      local.get 4
      i32.const -2
      i32.and
      i32.store
      local.get 1
      i32.const 4
      i32.add
      local.get 1
      i32.load
      i32.const -4
      i32.and
      i32.add
      local.tee 0
      local.get 0
      i32.load
      i32.const -3
      i32.and
      i32.store
    end
    local.get 1)
  (func (;10;) (type 7) (param i32 i32 i64)
    (local i32 i32 i32)
    local.get 2
    local.get 1
    i64.extend_i32_u
    i64.lt_u
    if  ;; label = @1
      i32.const 0
      i32.const 1056
      i32.const 382
      i32.const 14
      call 0
      unreachable
    end
    local.get 1
    i32.const 19
    i32.add
    i32.const -16
    i32.and
    i32.const 4
    i32.sub
    local.set 1
    local.get 0
    i32.load offset=1568
    local.tee 3
    if  ;; label = @1
      local.get 3
      i32.const 4
      i32.add
      local.get 1
      i32.gt_u
      if  ;; label = @2
        i32.const 0
        i32.const 1056
        i32.const 389
        i32.const 16
        call 0
        unreachable
      end
      local.get 3
      local.get 1
      i32.const 16
      i32.sub
      local.tee 5
      i32.eq
      if  ;; label = @2
        local.get 3
        i32.load
        local.set 4
        local.get 5
        local.set 1
      end
    else
      local.get 0
      i32.const 1572
      i32.add
      local.get 1
      i32.gt_u
      if  ;; label = @2
        i32.const 0
        i32.const 1056
        i32.const 402
        i32.const 5
        call 0
        unreachable
      end
    end
    local.get 2
    i32.wrap_i64
    i32.const -16
    i32.and
    local.get 1
    i32.sub
    local.tee 3
    i32.const 20
    i32.lt_u
    if  ;; label = @1
      return
    end
    local.get 1
    local.get 4
    i32.const 2
    i32.and
    local.get 3
    i32.const 8
    i32.sub
    local.tee 3
    i32.const 1
    i32.or
    i32.or
    i32.store
    local.get 1
    i32.const 0
    i32.store offset=4
    local.get 1
    i32.const 0
    i32.store offset=8
    local.get 1
    i32.const 4
    i32.add
    local.get 3
    i32.add
    local.tee 3
    i32.const 2
    i32.store
    local.get 0
    local.get 3
    i32.store offset=1568
    local.get 0
    local.get 1
    call 4)
  (func (;11;) (type 0) (param i32)
    (local i32 i32)
    local.get 0
    i32.const 34356
    i32.lt_u
    if  ;; label = @1
      return
    end
    global.get 0
    i32.eqz
    if  ;; label = @1
      call 5
    end
    global.get 0
    local.get 0
    i32.const 4
    i32.sub
    local.set 1
    local.get 0
    i32.const 15
    i32.and
    i32.const 1
    local.get 0
    select
    if (result i32)  ;; label = @1
      i32.const 1
    else
      local.get 1
      i32.load
      i32.const 1
      i32.and
    end
    if  ;; label = @1
      i32.const 0
      i32.const 1056
      i32.const 562
      i32.const 3
      call 0
      unreachable
    end
    local.get 1
    local.get 1
    i32.load
    i32.const 1
    i32.or
    i32.store
    local.get 1
    call 4)
  (func (;12;) (type 2)
    (local i32 i32)
    i32.const 1312
    call 1
    i32.const 1120
    call 1
    i32.const 1456
    call 1
    i32.const 1520
    call 1
    global.get 5
    local.tee 1
    i32.load offset=4
    i32.const -4
    i32.and
    local.set 0
    loop  ;; label = @1
      local.get 0
      local.get 1
      i32.ne
      if  ;; label = @2
        local.get 0
        i32.load offset=4
        i32.const 3
        i32.and
        i32.const 3
        i32.ne
        if  ;; label = @3
          i32.const 0
          i32.const 1184
          i32.const 160
          i32.const 16
          call 0
          unreachable
        end
        local.get 0
        i32.const 20
        i32.add
        call 7
        local.get 0
        i32.load offset=4
        i32.const -4
        i32.and
        local.set 0
        br 1 (;@1;)
      end
    end)
  (func (;13;) (type 0) (param i32)
    (local i32 i32 i32)
    local.get 0
    global.get 6
    i32.eq
    if  ;; label = @1
      local.get 0
      i32.load offset=8
      local.tee 1
      i32.eqz
      if  ;; label = @2
        i32.const 0
        i32.const 1184
        i32.const 148
        i32.const 30
        call 0
        unreachable
      end
      local.get 1
      global.set 6
    end
    local.get 0
    call 6
    global.get 7
    local.set 1
    local.get 0
    i32.load offset=12
    local.tee 2
    i32.const 2
    i32.le_u
    if (result i32)  ;; label = @1
      i32.const 1
    else
      local.get 2
      i32.const 1568
      i32.load
      i32.gt_u
      if  ;; label = @2
        i32.const 1312
        i32.const 1376
        i32.const 21
        i32.const 28
        call 0
        unreachable
      end
      local.get 2
      i32.const 2
      i32.shl
      i32.const 1572
      i32.add
      i32.load
      i32.const 32
      i32.and
    end
    local.set 3
    local.get 1
    i32.load offset=8
    local.set 2
    local.get 0
    global.get 8
    i32.eqz
    i32.const 2
    local.get 3
    select
    local.get 1
    i32.or
    i32.store offset=4
    local.get 0
    local.get 2
    i32.store offset=8
    local.get 2
    local.get 0
    local.get 2
    i32.load offset=4
    i32.const 3
    i32.and
    i32.or
    i32.store offset=4
    local.get 1
    local.get 0
    i32.store offset=8)
  (func (;14;) (type 2)
    memory.size
    i32.const 16
    i32.shl
    i32.const 34356
    i32.sub
    i32.const 1
    i32.shr_u
    global.set 2
    i32.const 1236
    i32.const 1232
    i32.store
    i32.const 1240
    i32.const 1232
    i32.store
    i32.const 1232
    global.set 5
    i32.const 1268
    i32.const 1264
    i32.store
    i32.const 1272
    i32.const 1264
    i32.store
    i32.const 1264
    global.set 7
    i32.const 1412
    i32.const 1408
    i32.store
    i32.const 1416
    i32.const 1408
    i32.store
    i32.const 1408
    global.set 9)
  (func (;15;) (type 0) (param i32)
    (local i32 i32)
    local.get 0
    i32.eqz
    if  ;; label = @1
      return
    end
    local.get 0
    i32.const 20
    i32.sub
    local.tee 1
    i32.load offset=4
    i32.const 3
    i32.and
    i32.const 3
    i32.ne
    if  ;; label = @1
      i32.const 1520
      i32.const 1184
      i32.const 352
      i32.const 5
      call 0
      unreachable
    end
    global.get 3
    i32.const 1
    i32.eq
    if  ;; label = @1
      local.get 1
      call 13
    else
      local.get 1
      call 6
      global.get 9
      local.tee 0
      i32.load offset=8
      local.set 2
      local.get 1
      local.get 0
      global.get 8
      i32.or
      i32.store offset=4
      local.get 1
      local.get 2
      i32.store offset=8
      local.get 2
      local.get 1
      local.get 2
      i32.load offset=4
      i32.const 3
      i32.and
      i32.or
      i32.store offset=4
      local.get 0
      local.get 1
      i32.store offset=8
    end)
  (func (;16;) (type 5) (param i32) (result i32)
    (local i32 i32 i32)
    local.get 0
    if  ;; label = @1
      local.get 0
      i32.const 20
      i32.sub
      local.tee 1
      i32.load offset=4
      i32.const 3
      i32.and
      i32.const 3
      i32.eq
      if  ;; label = @2
        i32.const 1456
        i32.const 1184
        i32.const 338
        i32.const 7
        call 0
        unreachable
      end
      local.get 1
      call 6
      global.get 5
      local.tee 3
      i32.load offset=8
      local.set 2
      local.get 1
      local.get 3
      i32.const 3
      i32.or
      i32.store offset=4
      local.get 1
      local.get 2
      i32.store offset=8
      local.get 2
      local.get 1
      local.get 2
      i32.load offset=4
      i32.const 3
      i32.and
      i32.or
      i32.store offset=4
      local.get 3
      local.get 1
      i32.store offset=8
    end
    local.get 0)
  (func (;17;) (type 1) (param i32 i32) (result i32)
    (local i32 i32)
    local.get 0
    i32.const 1073741804
    i32.ge_u
    if  ;; label = @1
      i32.const 1120
      i32.const 1184
      i32.const 261
      i32.const 31
      call 0
      unreachable
    end
    global.get 1
    global.get 2
    i32.ge_u
    if  ;; label = @1
      block  ;; label = @2
        i32.const 2048
        local.set 2
        loop  ;; label = @3
          local.get 2
          call 2
          i32.sub
          local.set 2
          global.get 3
          i32.eqz
          if  ;; label = @4
            global.get 1
            i32.const 1
            i32.shl
            i32.const 1024
            i32.add
            global.set 2
            br 2 (;@2;)
          end
          local.get 2
          i32.const 0
          i32.gt_s
          br_if 0 (;@3;)
        end
        global.get 1
        global.get 1
        global.get 2
        i32.sub
        i32.const 1024
        i32.lt_u
        i32.const 10
        i32.shl
        i32.add
        global.set 2
      end
    end
    global.get 0
    i32.eqz
    if  ;; label = @1
      call 5
    end
    global.get 0
    local.get 0
    i32.const 16
    i32.add
    call 9
    local.tee 2
    local.get 1
    i32.store offset=12
    local.get 2
    local.get 0
    i32.store offset=16
    global.get 9
    local.tee 1
    i32.load offset=8
    local.set 3
    local.get 2
    local.get 1
    global.get 8
    i32.or
    i32.store offset=4
    local.get 2
    local.get 3
    i32.store offset=8
    local.get 3
    local.get 2
    local.get 3
    i32.load offset=4
    i32.const 3
    i32.and
    i32.or
    i32.store offset=4
    local.get 1
    local.get 2
    i32.store offset=8
    global.get 1
    local.get 2
    i32.load
    i32.const -4
    i32.and
    i32.const 4
    i32.add
    i32.add
    global.set 1
    local.get 2
    i32.const 20
    i32.add
    local.tee 1
    i32.const 0
    local.get 0
    memory.fill
    local.get 1)
  (func (;18;) (type 2)
    global.get 3
    i32.const 0
    i32.gt_s
    if  ;; label = @1
      loop  ;; label = @2
        global.get 3
        if  ;; label = @3
          call 2
          drop
          br 1 (;@2;)
        end
      end
    end
    call 2
    drop
    loop  ;; label = @1
      global.get 3
      if  ;; label = @2
        call 2
        drop
        br 1 (;@1;)
      end
    end
    global.get 1
    i64.extend_i32_u
    i64.const 200
    i64.mul
    i64.const 100
    i64.div_u
    i32.wrap_i64
    i32.const 1024
    i32.add
    global.set 2)
  (func (;19;) (type 3) (param i32 i32 i32 i32)
    (local i32 i32 v128)
    local.get 3
    i8x16.splat
    local.set 6
    loop  ;; label = @1
      local.get 4
      i32.const 16
      i32.add
      local.tee 5
      local.get 2
      i32.le_s
      if  ;; label = @2
        local.get 1
        local.get 4
        i32.add
        local.get 0
        local.get 4
        i32.add
        v128.load
        local.get 6
        i8x16.ge_u
        v128.store
        local.get 5
        local.set 4
        br 1 (;@1;)
      end
    end
    loop  ;; label = @1
      local.get 2
      local.get 4
      i32.gt_s
      if  ;; label = @2
        local.get 1
        local.get 4
        i32.add
        i32.const 255
        i32.const 0
        local.get 0
        local.get 4
        i32.add
        i32.load8_u
        local.get 3
        i32.const 255
        i32.and
        i32.ge_u
        select
        i32.store8
        local.get 4
        i32.const 1
        i32.add
        local.set 4
        br 1 (;@1;)
      end
    end)
  (func (;20;) (type 8) (param i32 i32) (result i64)
    (local i32 i32 i64 v128)
    loop  ;; label = @1
      local.get 3
      i32.const 16
      i32.add
      local.tee 2
      local.get 1
      i32.le_s
      if  ;; label = @2
        local.get 0
        local.get 3
        i32.add
        v128.load
        local.tee 5
        i8x16.extract_lane_u 15
        i32.const 255
        i32.and
        i64.extend_i32_u
        local.get 5
        i8x16.extract_lane_u 14
        i32.const 255
        i32.and
        i64.extend_i32_u
        local.get 5
        i8x16.extract_lane_u 13
        i32.const 255
        i32.and
        i64.extend_i32_u
        local.get 5
        i8x16.extract_lane_u 12
        i32.const 255
        i32.and
        i64.extend_i32_u
        local.get 5
        i8x16.extract_lane_u 11
        i32.const 255
        i32.and
        i64.extend_i32_u
        local.get 5
        i8x16.extract_lane_u 10
        i32.const 255
        i32.and
        i64.extend_i32_u
        local.get 5
        i8x16.extract_lane_u 9
        i32.const 255
        i32.and
        i64.extend_i32_u
        local.get 5
        i8x16.extract_lane_u 8
        i32.const 255
        i32.and
        i64.extend_i32_u
        local.get 5
        i8x16.extract_lane_u 7
        i32.const 255
        i32.and
        i64.extend_i32_u
        local.get 5
        i8x16.extract_lane_u 6
        i32.const 255
        i32.and
        i64.extend_i32_u
        local.get 5
        i8x16.extract_lane_u 5
        i32.const 255
        i32.and
        i64.extend_i32_u
        local.get 5
        i8x16.extract_lane_u 4
        i32.const 255
        i32.and
        i64.extend_i32_u
        local.get 5
        i8x16.extract_lane_u 3
        i32.const 255
        i32.and
        i64.extend_i32_u
        local.get 5
        i8x16.extract_lane_u 2
        i32.const 255
        i32.and
        i64.extend_i32_u
        local.get 5
        i8x16.extract_lane_u 1
        i32.const 255
        i32.and
        i64.extend_i32_u
        local.get 4
        local.get 5
        i8x16.extract_lane_u 0
        i32.const 255
        i32.and
        i64.extend_i32_u
        i64.add
        i64.add
        i64.add
        i64.add
        i64.add
        i64.add
        i64.add
        i64.add
        i64.add
        i64.add
        i64.add
        i64.add
        i64.add
        i64.add
        i64.add
        i64.add
        local.set 4
        local.get 2
        local.set 3
        br 1 (;@1;)
      end
    end
    loop  ;; label = @1
      local.get 1
      local.get 3
      i32.gt_s
      if  ;; label = @2
        local.get 4
        local.get 0
        local.get 3
        i32.add
        i64.load8_u
        i64.add
        local.set 4
        local.get 3
        i32.const 1
        i32.add
        local.set 3
        br 1 (;@1;)
      end
    end
    local.get 4)
  (func (;21;) (type 1) (param i32 i32) (result i32)
    (local i32 i32 i32 i32 i32 i32 i32 i32 i32 i32 i32 i32 i32 i32 i32 i32 i32 v128)
    local.get 1
    i32.const 0
    i32.le_s
    if  ;; label = @1
      i32.const 0
      return
    end
    loop  ;; label = @1
      local.get 4
      i32.const 16
      i32.add
      local.tee 2
      local.get 1
      i32.le_s
      if  ;; label = @2
        local.get 19
        local.get 0
        local.get 4
        i32.add
        v128.load
        i8x16.max_u
        local.set 19
        local.get 2
        local.set 4
        br 1 (;@1;)
      end
    end
    local.get 19
    i8x16.extract_lane_u 0
    local.tee 18
    i32.const 255
    i32.and
    i32.eqz
    if  ;; label = @1
      i32.const 0
      local.set 18
    end
    local.get 19
    i8x16.extract_lane_u 1
    local.tee 17
    i32.const 255
    i32.and
    local.get 18
    i32.const 255
    i32.and
    i32.le_u
    if  ;; label = @1
      local.get 18
      local.set 17
    end
    local.get 19
    i8x16.extract_lane_u 2
    local.tee 16
    i32.const 255
    i32.and
    local.get 17
    i32.const 255
    i32.and
    i32.le_u
    if  ;; label = @1
      local.get 17
      local.set 16
    end
    local.get 19
    i8x16.extract_lane_u 3
    local.tee 15
    i32.const 255
    i32.and
    local.get 16
    i32.const 255
    i32.and
    i32.le_u
    if  ;; label = @1
      local.get 16
      local.set 15
    end
    local.get 19
    i8x16.extract_lane_u 4
    local.tee 14
    i32.const 255
    i32.and
    local.get 15
    i32.const 255
    i32.and
    i32.le_u
    if  ;; label = @1
      local.get 15
      local.set 14
    end
    local.get 19
    i8x16.extract_lane_u 5
    local.tee 13
    i32.const 255
    i32.and
    local.get 14
    i32.const 255
    i32.and
    i32.le_u
    if  ;; label = @1
      local.get 14
      local.set 13
    end
    local.get 19
    i8x16.extract_lane_u 6
    local.tee 12
    i32.const 255
    i32.and
    local.get 13
    i32.const 255
    i32.and
    i32.le_u
    if  ;; label = @1
      local.get 13
      local.set 12
    end
    local.get 19
    i8x16.extract_lane_u 7
    local.tee 11
    i32.const 255
    i32.and
    local.get 12
    i32.const 255
    i32.and
    i32.le_u
    if  ;; label = @1
      local.get 12
      local.set 11
    end
    local.get 19
    i8x16.extract_lane_u 8
    local.tee 10
    i32.const 255
    i32.and
    local.get 11
    i32.const 255
    i32.and
    i32.le_u
    if  ;; label = @1
      local.get 11
      local.set 10
    end
    local.get 19
    i8x16.extract_lane_u 9
    local.tee 9
    i32.const 255
    i32.and
    local.get 10
    i32.const 255
    i32.and
    i32.le_u
    if  ;; label = @1
      local.get 10
      local.set 9
    end
    local.get 19
    i8x16.extract_lane_u 10
    local.tee 8
    i32.const 255
    i32.and
    local.get 9
    i32.const 255
    i32.and
    i32.le_u
    if  ;; label = @1
      local.get 9
      local.set 8
    end
    local.get 19
    i8x16.extract_lane_u 11
    local.tee 7
    i32.const 255
    i32.and
    local.get 8
    i32.const 255
    i32.and
    i32.le_u
    if  ;; label = @1
      local.get 8
      local.set 7
    end
    local.get 19
    i8x16.extract_lane_u 12
    local.tee 6
    i32.const 255
    i32.and
    local.get 7
    i32.const 255
    i32.and
    i32.le_u
    if  ;; label = @1
      local.get 7
      local.set 6
    end
    local.get 19
    i8x16.extract_lane_u 13
    local.tee 5
    i32.const 255
    i32.and
    local.get 6
    i32.const 255
    i32.and
    i32.le_u
    if  ;; label = @1
      local.get 6
      local.set 5
    end
    local.get 19
    i8x16.extract_lane_u 14
    local.tee 3
    i32.const 255
    i32.and
    local.get 5
    i32.const 255
    i32.and
    i32.le_u
    if  ;; label = @1
      local.get 5
      local.set 3
    end
    local.get 19
    i8x16.extract_lane_u 15
    local.tee 2
    i32.const 255
    i32.and
    local.get 3
    i32.const 255
    i32.and
    i32.le_u
    if  ;; label = @1
      local.get 3
      local.set 2
    end
    loop  ;; label = @1
      local.get 1
      local.get 4
      i32.gt_s
      if  ;; label = @2
        local.get 0
        local.get 4
        i32.add
        i32.load8_u
        local.tee 3
        local.get 2
        i32.const 255
        i32.and
        i32.gt_u
        if  ;; label = @3
          local.get 3
          local.set 2
        end
        local.get 4
        i32.const 1
        i32.add
        local.set 4
        br 1 (;@1;)
      end
    end
    local.get 2
    i32.const 255
    i32.and)
  (func (;22;) (type 9) (param i32 i32 i32)
    (local i32 i32 v128)
    local.get 2
    i8x16.splat
    local.set 5
    loop  ;; label = @1
      local.get 3
      i32.const 16
      i32.add
      local.tee 4
      local.get 1
      i32.le_s
      if  ;; label = @2
        local.get 0
        local.get 3
        i32.add
        local.get 5
        v128.store
        local.get 4
        local.set 3
        br 1 (;@1;)
      end
    end
    loop  ;; label = @1
      local.get 1
      local.get 3
      i32.gt_s
      if  ;; label = @2
        local.get 0
        local.get 3
        i32.add
        local.get 2
        i32.store8
        local.get 3
        i32.const 1
        i32.add
        local.set 3
        br 1 (;@1;)
      end
    end)
  (func (;23;) (type 0) (param i32)
    local.get 0
    call 11)
  (func (;24;) (type 1) (param i32 i32) (result i32)
    (local i32 i32 i32)
    loop  ;; label = @1
      local.get 2
      i32.const 16
      i32.add
      local.tee 3
      local.get 1
      i32.le_s
      if  ;; label = @2
        local.get 4
        local.get 0
        local.get 2
        i32.add
        v128.load
        v128.const i32x4 0x00000000 0x00000000 0x00000000 0x00000000
        i8x16.ne
        i8x16.bitmask
        i32.popcnt
        i32.add
        local.set 4
        local.get 3
        local.set 2
        br 1 (;@1;)
      end
    end
    loop  ;; label = @1
      local.get 1
      local.get 2
      i32.gt_s
      if  ;; label = @2
        local.get 4
        i32.const 1
        i32.add
        local.get 4
        local.get 0
        local.get 2
        i32.add
        i32.load8_u
        select
        local.set 4
        local.get 2
        i32.const 1
        i32.add
        local.set 2
        br 1 (;@1;)
      end
    end
    local.get 4)
  (func (;25;) (type 5) (param i32) (result i32)
    global.get 0
    i32.eqz
    if  ;; label = @1
      call 5
    end
    global.get 0
    local.get 0
    call 9
    i32.const 4
    i32.add)
  (memory (;0;) 1)
  (global (;0;) (mut i32) (i32.const 0))
  (global (;1;) (mut i32) (i32.const 0))
  (global (;2;) (mut i32) (i32.const 0))
  (global (;3;) (mut i32) (i32.const 0))
  (global (;4;) (mut i32) (i32.const 0))
  (global (;5;) (mut i32) (i32.const 0))
  (global (;6;) (mut i32) (i32.const 0))
  (global (;7;) (mut i32) (i32.const 0))
  (global (;8;) (mut i32) (i32.const 0))
  (global (;9;) (mut i32) (i32.const 0))
  (global (;10;) i32 (i32.const 1568))
  (func (;26;) (type 10) (param i32 i32 i32 i32 i32 i32 i32 i32 i32 i32 i32 i32)
    (local i32 i32 i32 i32)
    local.get 9 ;; sz
    i32.const 0
    i32.le_s
    if
      return
    end
    local.get 10 ;; sy
    i32.const 0
    i32.le_s
    if
      return
    end
    local.get 11 ;; sx
    i32.const 0
    i32.le_s
    if
      return
    end
    i32.const 0
    local.set 12 ;; z = 0
    loop ;; outer z
      local.get 3 ;; srcPtr
      local.get 12 ;; z
      local.get 4 ;; srcStrideZ
      i32.mul
      i32.add
      local.set 13 ;; srcZ
      local.get 0 ;; dstPtr
      local.get 6 ;; oz
      local.get 12 ;; z
      i32.add
      local.get 1 ;; dstStrideZ
      i32.mul
      i32.add
      local.set 14 ;; dstZ
      i32.const 0
      local.set 15 ;; y = 0
      loop ;; inner y
        local.get 14 ;; dstZ
        local.get 7 ;; oy
        local.get 15 ;; y
        i32.add
        local.get 2 ;; dstStrideY
        i32.mul
        i32.add
        local.get 8 ;; ox
        i32.add ;; dstRow
        local.get 13 ;; srcZ
        local.get 15 ;; y
        local.get 5 ;; srcStrideY
        i32.mul
        i32.add ;; srcRow
        local.get 11 ;; sx
        memory.copy
        local.get 15
        i32.const 1
        i32.add
        local.tee 15
        local.get 10 ;; sy
        i32.lt_s
        br_if 0
      end
      local.get 12
      i32.const 1
      i32.add
      local.tee 12
      local.get 9 ;; sz
      i32.lt_s
      br_if 0
    end)
  (export "allocate" (func 25))
  (export "assignRegion" (func 26))
  (export "deallocate" (func 23))
  (export "fillRegion" (func 22))
  (export "countNonZero" (func 24))
  (export "sumRegion" (func 20))
  (export "maxRegion" (func 21))
  (export "thresholdMask" (func 19))
  (export "__new" (func 17))
  (export "__pin" (func 16))
  (export "__unpin" (func 15))
  (export "__collect" (func 18))
  (export "__rtti_base" (global 10))
  (export "memory" (memory 0))
  (start 14)
  (data (;0;) (i32.const 1036) "<")
  (data (;1;) (i32.const 1048) "\02\00\00\00\1e\00\00\00~\00l\00i\00b\00/\00r\00t\00/\00t\00l\00s\00f\00.\00t\00s")
  (data (;2;) (i32.const 1100) "<")
  (data (;3;) (i32.const 1112) "\02\00\00\00(\00\00\00A\00l\00l\00o\00c\00a\00t\00i\00o\00n\00 \00t\00o\00o\00 \00l\00a\00r\00g\00e")
  (data (;4;) (i32.const 1164) "<")
  (data (;5;) (i32.const 1176) "\02\00\00\00 \00\00\00~\00l\00i\00b\00/\00r\00t\00/\00i\00t\00c\00m\00s\00.\00t\00s")
  (data (;6;) (i32.const 1292) "<")
  (data (;7;) (i32.const 1304) "\02\00\00\00$\00\00\00I\00n\00d\00e\00x\00 \00o\00u\00t\00 \00o\00f\00 \00r\00a\00n\00g\00e")
  (data (;8;) (i32.const 1356) ",")
  (data (;9;) (i32.const 1368) "\02\00\00\00\14\00\00\00~\00l\00i\00b\00/\00r\00t\00.\00t\00s")
  (data (;10;) (i32.const 1436) "<")
  (data (;11;) (i32.const 1448) "\02\00\00\00*\00\00\00O\00b\00j\00e\00c\00t\00 \00a\00l\00r\00e\00a\00d\00y\00 \00p\00i\00n\00n\00e\00d")
  (data (;12;) (i32.const 1500) "<")
  (data (;13;) (i32.const 1512) "\02\00\00\00(\00\00\00O\00b\00j\00e\00c\00t\00 \00i\00s\00 \00n\00o\00t\00 \00p\00i\00n\00n\00e\00d")
  (data (;14;) (i32.const 1568) "\04\00\00\00 \00\00\00 \00\00\00 "))
